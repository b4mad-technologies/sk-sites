import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { validateFirstLife } from './first-life.mjs';

export const PATH = '/observations/latest.json';
export const MAX_LINE_BYTES = 1024;
export const MAX_AGE_MS = 90_000;
export const MAX_FUTURE_MS = 5_000;

function parseObservation(bytes, now, watermark, validateRecord) {
  const raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  const record = validateRecord(raw);
  if (!record || record.schema !== 1 || typeof record.observedAt !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(record.observedAt)) throw Error('Invalid capture');
  const captured = Date.parse(record.observedAt);
  if (!Number.isFinite(captured) || new Date(captured).toISOString() !== record.observedAt
    || captured > now + MAX_FUTURE_MS || captured < watermark) {
    throw Error('Invalid observation');
  }
  return { record, captured };
}

// Internal preview bridge. A trusted local caller may inject an allowlisted scenario
// validator; the CLI always uses validateFirstLife. No HTTP, environment or CLI
// option can select a validator or an upstream.
// Input is already sanitized NDJSON, never CLI output.
// Example: producer | node scripts/observatory/serve.mjs
// No collector, credentials, URL options, replay conversion or browser state lives here.
// A successful GET is exactly the capture object. 503 {error:'stale'} or
// {error:'unavailable'} lets a viewer retain and label its own last known value.
// EOF completes the final line; the last capture then ages normally. Input errors
// invalidate it. A later valid line can recover, but cannot regress the watermark.
export function createBridge({ input, now = Date.now, validateRecord = validateFirstLife }) {
  let latest;
  let watermark = -Infinity;
  let pending = Buffer.alloc(0);
  let discarding = false;

  function invalidate() {
    latest = undefined;
  }

  function accept(line) {
    try {
      const { record, captured } = parseObservation(line, now(), watermark, validateRecord);
      latest = { record, captured };
      watermark = captured;
    } catch {
      invalidate();
    }
  }

  function onData(chunk) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    let offset = 0;
    while (offset < bytes.length) {
      const newline = bytes.indexOf(10, offset);
      const end = newline === -1 ? bytes.length : newline;
      if (!discarding && pending.length + end - offset > MAX_LINE_BYTES) {
        invalidate();
        pending = Buffer.alloc(0);
        discarding = true;
      }
      if (!discarding) {
        // Copy only the bounded fragment; do not retain a large input chunk.
        pending = Buffer.concat([pending, bytes.subarray(offset, end)]);
      }
      if (newline !== -1) {
        if (!discarding) accept(pending);
        pending = Buffer.alloc(0);
        discarding = false;
      }
      offset = end + 1;
    }
  }

  function onEnd() {
    if (pending.length) accept(pending);
    pending = Buffer.alloc(0);
  }

  function onError() {
    invalidate();
    pending = Buffer.alloc(0);
    discarding = true;
  }

  const server = createServer((request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    const reply = (status, body) => {
      response.writeHead(status);
      response.end(JSON.stringify(body));
    };
    if (request.url !== PATH) return reply(404, { error: 'not_found' });
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      return reply(405, { error: 'method_not_allowed' });
    }
    // GET reads state only. It never advances captures, consumes input or resets age.
    if (!latest || latest.captured > now() + MAX_FUTURE_MS) {
      return reply(503, { error: 'unavailable' });
    }
    if (now() - latest.captured > MAX_AGE_MS) return reply(503, { error: 'stale' });
    reply(200, latest.record);
  });
  input.on('data', onData);
  input.on('end', onEnd);
  input.on('error', onError);
  server.once('close', () => {
    input.off('data', onData);
    input.off('end', onEnd);
    input.off('error', onError);
    pending = Buffer.alloc(0);
    latest = undefined;
  });
  return server;
}

// Port 0 is available to offline tests; the CLI always uses 127.0.0.1:4391.
export function listenBridge({ input, now = Date.now, port = 4391, validateRecord = validateFirstLife }) {
  const server = createBridge({ input, now, validateRecord });
  server.listen(port, '127.0.0.1');
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 2) {
    process.stderr.write('Usage: node scripts/observatory/serve.mjs < observations.ndjson\n');
    process.exitCode = 1;
  } else {
    const server = listenBridge({ input: process.stdin });
    server.on('error', () => {
      process.stderr.write('Observatory bridge could not listen on 127.0.0.1:4391\n');
      process.exitCode = 1;
      process.stdin.destroy();
    });
  }
}
