import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { PassThrough } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { listenBridge, MAX_LINE_BYTES, PATH } from './serve.mjs';

const captured = Date.parse('2026-12-15T21:59:03.123Z');
const observation = (overrides = {}) => ({
  schema: 1, observedAt: new Date(captured).toISOString(), actors: 1, places: 1, energy: 1,
  ...overrides,
});

async function fixture(t) {
  const input = new PassThrough();
  let time = captured;
  const server = listenBridge({ input, now: () => time, port: 0 });
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    input.destroy();
  });
  await once(server, 'listening');
  assert.equal(server.address().address, '127.0.0.1');
  assert.notEqual(server.address().port, 0);
  function get(path = PATH, method = 'GET', headers = {}) {
    return new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port: server.address().port,
        path, method, headers, agent: false }, res => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { body += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers,
          body: body ? JSON.parse(body) : undefined }));
      });
      req.on('error', reject);
      req.end();
    });
  }
  return { input, server, get, setTime: value => { time = value; },
    write: value => input.write(`${JSON.stringify(value)}\n`) };
}

test('exact latest object, bounded state semantics, no cache or CORS, and pure GET', async t => {
  const f = await fixture(t);
  assert.deepEqual((await f.get()).body, { error: 'unavailable' });
  assert.equal((await f.get()).status, 503);
  const first = observation();
  f.write(first);
  const result = await f.get(PATH, 'GET', { Origin: 'https://example.test' });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, first);
  assert.equal(result.headers['cache-control'], 'no-store');
  assert.equal(result.headers['access-control-allow-origin'], undefined);
  assert.equal(result.headers['content-type'], 'application/json; charset=utf-8');
  f.setTime(captured + 1_000);
  assert.deepEqual((await f.get()).body, first);
  const next = observation({ observedAt: new Date(captured + 1_000).toISOString(),
    actors: Number.MAX_SAFE_INTEGER, places: 2, energy: 0 });
  f.write(next);
  assert.deepEqual((await f.get()).body, next);
  assert.equal((await f.get('/')).status, 404);
  assert.equal((await f.get(`${PATH}?refresh=1`)).status, 404);
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD']) {
    const response = await f.get(PATH, method);
    assert.equal(response.status, 405);
    assert.equal(response.headers.allow, 'GET');
    assert.equal(response.headers['access-control-allow-origin'], undefined);
  }
  assert.deepEqual((await f.get()).body, next);
});

test('capture age boundaries, stale response, and recovery use capture time', async t => {
  const f = await fixture(t);
  f.write(observation());
  f.setTime(captured + 90_000);
  assert.equal((await f.get()).status, 200);
  f.setTime(captured + 90_001);
  assert.deepEqual((await f.get()).body, { error: 'stale' });
  assert.equal((await f.get()).status, 503);
  f.write(observation({ observedAt: new Date(captured + 90_001).toISOString() }));
  assert.equal((await f.get()).status, 200);
});

test('future tolerance is inclusive and larger future captures invalidate immediately', async t => {
  const f = await fixture(t);
  f.write(observation({ observedAt: new Date(captured + 5_000).toISOString() }));
  assert.equal((await f.get()).status, 200);
  f.write(observation({ observedAt: new Date(captured + 5_001).toISOString() }));
  assert.equal((await f.get()).status, 503);
  f.setTime(captured + 1);
  assert.equal((await f.get()).status, 503);
  f.write(observation({ observedAt: new Date(captured + 5_001).toISOString() }));
  assert.equal((await f.get()).status, 200);
});

test('regressions invalidate and watermark survives invalid input', async t => {
  const f = await fixture(t);
  f.write(observation());
  f.write(observation({ observedAt: new Date(captured - 1).toISOString() }));
  assert.equal((await f.get()).status, 503);
  f.input.write('invalid\n');
  f.write(observation({ observedAt: new Date(captured - 2).toISOString() }));
  assert.equal((await f.get()).status, 503);
  f.write(observation());
  assert.equal((await f.get()).status, 200);
});

const invalidRecords = [
  null, [], {}, true, 1, 'text',
  observation({ schema: 2 }), observation({ schema: '1' }),
  observation({ actors: 0 }), observation({ actors: -1 }),
  observation({ actors: 1.5 }), observation({ actors: '1' }),
  observation({ actors: Number.MAX_SAFE_INTEGER + 1 }),
  observation({ places: 0 }), observation({ places: -1 }),
  observation({ places: 1.5 }), observation({ places: '1' }),
  observation({ places: Number.MAX_SAFE_INTEGER + 1 }),
  observation({ energy: null }), observation({ energy: true }),
  observation({ energy: 2 }), observation({ energy: '1' }),
  observation({ observedAt: '2026-12-15T21:59:03Z' }),
  observation({ observedAt: '2026-12-15T22:59:03.123+01:00' }),
  observation({ observedAt: '2026-02-30T21:59:03.123Z' }),
  observation({ observedAt: '2026-12-15T24:00:00.000Z' }),
  observation({ observedAt: 'not a date' }), observation({ observedAt: captured }),
  observation({ extra: 'untrusted text' }),
  { ok: true, details: { items: [] } },
  { schema: 1, observedAt: new Date(captured).toISOString(), temperatureC: 18.5, rainfallMm: 2.4 },
  { date: '2026-12-15', event: 'survey', actors: 1, places: 1, energy: 1 },
  ...Object.keys(observation()).map(key => {
    const record = observation();
    delete record[key];
    return record;
  }),
];

test('strict whitelist and values: every invalid record removes fresh availability', async t => {
  const f = await fixture(t);
  for (const record of invalidRecords) {
    f.write(observation());
    assert.equal((await f.get()).status, 200);
    f.write(record);
    const response = await f.get();
    assert.equal(response.status, 503);
    assert.deepEqual(response.body, { error: 'unavailable' });
  }
  f.write(observation());
  assert.equal((await f.get()).status, 200);
});

test('bounded framing rejects oversized lines immediately, discards remainder, then recovers', async t => {
  const f = await fixture(t);
  const line = JSON.stringify(observation());
  f.input.write(`${line}${' '.repeat(MAX_LINE_BYTES - Buffer.byteLength(line))}\n`);
  assert.equal((await f.get()).status, 200);
  f.write(observation());
  f.input.write(Buffer.alloc(MAX_LINE_BYTES + 1, 32));
  assert.equal((await f.get()).status, 503);
  f.input.write(JSON.stringify(observation()));
  assert.equal((await f.get()).status, 503);
  f.input.write('\n');
  f.write(observation());
  assert.equal((await f.get()).status, 200);
  f.input.write(`${' '.repeat(MAX_LINE_BYTES * 10)}\n${JSON.stringify(observation())}\n`);
  assert.equal((await f.get()).status, 200);
});

test('clock rollback makes a future capture unavailable without mutating it on GET', async t => {
  const f = await fixture(t);
  f.write(observation());
  f.setTime(captured - 5_001);
  assert.equal((await f.get()).status, 503);
  f.setTime(captured);
  assert.deepEqual((await f.get()).body, observation());
});

test('closing the server releases its input listeners', async () => {
  const input = new PassThrough();
  const server = listenBridge({ input, port: 0 });
  await once(server, 'listening');
  await new Promise(resolve => server.close(resolve));
  for (const event of ['data', 'end', 'error']) assert.equal(input.listenerCount(event), 0);
  input.destroy();
});

test('split chunks, multiple lines, CRLF and final line without LF', async t => {
  const f = await fixture(t);
  const line = JSON.stringify(observation());
  f.input.write(line.slice(0, 20));
  assert.equal((await f.get()).status, 503);
  f.input.write(`${line.slice(20)}\r\n`);
  assert.equal((await f.get()).status, 200);
  f.input.write(`${line}\ninvalid\n`);
  assert.equal((await f.get()).status, 503);
  const ended = once(f.input, 'end');
  f.input.end(line);
  await ended;
  assert.deepEqual((await f.get()).body, observation());
  f.setTime(captured + 90_001);
  assert.equal((await f.get()).status, 503);
});

test('empty, malformed JSON, invalid UTF-8 and input errors fail closed', async t => {
  const f = await fixture(t);
  for (const bytes of ['\n', '{\n', Buffer.from([0xff, 10])]) {
    f.write(observation());
    f.input.write(bytes);
    assert.equal((await f.get()).status, 503);
  }
  f.write(observation());
  f.input.emit('error', Error('untrusted diagnostic'));
  assert.deepEqual((await f.get()).body, { error: 'unavailable' });
});

test('invalid unterminated final line invalidates the last observation', async t => {
  const f = await fixture(t);
  f.write(observation());
  const ended = once(f.input, 'end');
  f.input.end('{');
  await ended;
  assert.equal((await f.get()).status, 503);
});

test('CLI rejects arguments without listening or echoing their contents', () => {
  const result = spawnSync(process.execPath,
    [new URL('./serve.mjs', import.meta.url).pathname, '--url=untrusted'], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Usage:/);
  assert.doesNotMatch(result.stderr, /untrusted/);
});
