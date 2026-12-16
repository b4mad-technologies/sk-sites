import { once } from 'node:events';
import { PassThrough } from 'node:stream';
import { transferableAbortController } from 'node:util';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import { listenBridge } from '../../../scripts/observatory/serve.mjs';
import App from './Archive.svelte';
import Viewer from './Viewer.svelte';
import { weather, validateWeather } from './scenarios/weather';
import type { Scenario } from './scenario';
import { watchSnapshots } from './transport';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const row = {schema: 1, observedAt: '2026-12-15T21:59:03.123Z', temperatureC: 18.5, rainfallMm: 2.4};

it('renders a second scenario over the same bridge with a strict injected validator', async () => {
  const input = new PassThrough();
  const now = Date.now();
  const capture = {...row, observedAt: new Date(now).toISOString()};
  const nativeFetch = globalThis.fetch;
  const server = listenBridge({input, port: 0, now: () => now, validateRecord: validateWeather});
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected loopback listener');
  const origin = `http://127.0.0.1:${address.port}`;
  const fetcher = vi.fn<typeof fetch>((url, options) => {
    // Undici requires Node's AbortSignal; forward the jsdom signal across realms.
    const controller = transferableAbortController();
    if (options?.signal?.aborted) controller.abort();
    options?.signal?.addEventListener('abort', () => controller.abort(), {once: true});
    return nativeFetch(new URL(String(url), origin).href, {...options, signal: controller.signal});
  });
  vi.stubGlobal('fetch', fetcher);
  try {
    input.write(JSON.stringify(capture) + '\n');
    const bridgeResponse = await nativeFetch(origin + '/observations/latest.json');
    expect(await bridgeResponse.json()).toEqual(capture);
    render(Viewer, {scenario: weather, localEnabled: true});
    expect(screen.getByText('Synthetic weather fixture')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', {name: 'View local snapshots'}));
    await expect(fetcher.mock.results[0]!.value).resolves.toBeTruthy();
    await waitFor(() => expect(screen.getByText('Fresh', {exact: true})).toBeTruthy());
    expect(screen.getByText('Air temperature')).toBeTruthy();
    expect(screen.getByText('Daily rainfall')).toBeTruthy();
    expect(screen.getByText('°C')).toBeTruthy();
    expect(screen.getByText('mm')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/cell|energy/i);
    expect(screen.getByText(`Captured ${capture.observedAt}`)).toBeTruthy();
    const result = await nativeFetch(origin + '/observations/latest.json');
    expect(await result.json()).toEqual(capture);
    input.write(JSON.stringify({...capture, privateText: 'must not pass through'}) + '\n');
    expect((await nativeFetch(origin + '/observations/latest.json')).status).toBe(503);
    input.write(JSON.stringify({...capture, observedAt: new Date(now + 5_001).toISOString()}) + '\n');
    expect((await nativeFetch(origin + '/observations/latest.json')).status).toBe(503);
  } finally {
    cleanup(); server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve())); input.destroy();
  }
});

it('enforces common capture-time rules independently of an adapter parser', async () => {
  vi.useFakeTimers();
  const update = vi.fn();
  const stop = watchSnapshots(() => ({...weather.offlineFrame!, observedAt: 'invalid'}), update,
    vi.fn<typeof fetch>().mockResolvedValue({ok: true, json: async () => ({})} as Response));
  await vi.advanceTimersByTimeAsync(0);
  expect(update).toHaveBeenLastCalledWith({snapshot: null, availability: 'unavailable'});
  stop();
});

it.each([
  {...row, extra: 1}, {...row, temperatureC: 61}, {...row, rainfallMm: -1},
  {...row, rainfallMm: Infinity}, {...row, temperatureC: '18.5'}, {...row, observedAt: 'yesterday'},
])('refuses invalid scenario fields instead of displaying arbitrary payloads', value => {
  expect(() => weather.parseCapture(value, Date.parse(row.observedAt))).toThrow();
});

it('has an honest empty state when neither replay nor offline fallback exists', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'));
  vi.stubGlobal('fetch', fetcher);
  const scenario: Scenario = {...weather, offlineFrame: undefined, recordings: undefined};
  render(Viewer, {scenario, localEnabled: true});
  expect(screen.getByText('Unavailable', {exact: true})).toBeTruthy();
  expect(screen.queryByRole('definition')).toBeNull();
  await fireEvent.click(screen.getByRole('button', {name: 'View local snapshots'}));
  await vi.advanceTimersByTimeAsync(0);
  expect(screen.getByText('Unavailable', {exact: true})).toBeTruthy();
  expect(screen.getByText(/No offline observations are available. The next check/)).toBeTruthy();
  expect(screen.queryByRole('definition')).toBeNull();
});

it('aborts and fences old-scenario data when switching adapters and can switch back', async () => {
  vi.useFakeTimers();
  let resolve!: (response: Response) => void;
  const fetcher = vi.fn<typeof fetch>(() => new Promise(done => {resolve = done;}));
  vi.stubGlobal('fetch', fetcher);
  render(App, {localEnabled: true});
  await fireEvent.click(screen.getByRole('button', {name: 'View local snapshots'}));
  expect(fetcher).toHaveBeenCalledTimes(1);
  await fireEvent.change(screen.getByLabelText('Scenario'), {target: {value: 'weather'}});
  expect(document.activeElement).toBe(screen.getByLabelText('Scenario'));
  expect(fetcher.mock.calls[0]![1]!.signal!.aborted).toBe(true);
  expect(screen.getByText('Synthetic weather fixture')).toBeTruthy();
  resolve({ok: true, json: async () => ({schema:1, observedAt:new Date().toISOString(), actors:1, places:1, energy:1})} as Response);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Offline', {exact:true})).toBeTruthy();
  expect(screen.queryByText('Energy reserve')).toBeNull();
  await fireEvent.change(screen.getByLabelText('Scenario'), {target: {value: 'first-life'}});
  expect(screen.getByText('Energy reserve')).toBeTruthy();
  expect(screen.getByText('Recorded', {exact:true})).toBeTruthy();
  expect(screen.getAllByRole('button', {pressed:true})).toHaveLength(2);
});
