import { afterEach, describe, expect, it, vi } from 'vitest';
import { firstLife, parseSnapshot } from './scenarios/first-life';
import { freshness } from './scenario';
import { watchSnapshots, type LocalState } from './transport';

const now = Date.parse('2026-12-15T21:59:03.123Z');
const valid = { schema: 1, observedAt: new Date(now).toISOString(), actors: 1, places: 1, energy: 1 };
const response = (value: unknown) => ({ ok: true, json: async () => value }) as Response;
afterEach(() => vi.useRealTimers());

describe('the internal snapshot contract', () => {
  it('accepts only canonical captures and supported counters', () => {
    expect(parseSnapshot(valid, now)).toEqual(valid);
    expect(parseSnapshot({ ...valid, energy: 0, actors: Number.MAX_SAFE_INTEGER }, now).energy).toBe(0);
    expect(parseSnapshot({ ...valid, observedAt: new Date(now + 5_000).toISOString() }, now)).toBeTruthy();
  });
  it.each([
    null, [], {}, { ...valid, raw: 'extra' }, { ...valid, schema: 2 },
    { ...valid, actors: 0 }, { ...valid, places: -1 }, { ...valid, actors: 1.5 },
    { ...valid, places: Number.MAX_SAFE_INTEGER + 1 }, { ...valid, energy: 2 },
    { ...valid, energy: null }, { ...valid, actors: '1' },
    { ...valid, observedAt: '2026-12-15T21:59:03Z' },
    { ...valid, observedAt: '2026-12-15T22:59:03.123+01:00' },
    { ...valid, observedAt: '2026-02-30T21:59:03.123Z' },
    { ...valid, observedAt: new Date(now + 5_001).toISOString() },
  ])('refuses invalid data without using it: %j', value => {
    expect(() => parseSnapshot(value, now)).toThrow();
  });
  it('marks a capture stale only after 90 seconds, independently of request time', () => {
    const snapshot = parseSnapshot(valid, now);
    expect(freshness(snapshot, now + 90_000)).toBe('fresh');
    expect(freshness(snapshot, now + 90_001)).toBe('stale');
    expect(parseSnapshot(valid, now + 600_000).observedAt).toBe(valid.observedAt);
  });
});

describe('local read lifecycle', () => {
  it('polls every 15 seconds, preserves last known on failure, and recovers', async () => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    const states: LocalState[] = [];
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(response(valid))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(response({ ...valid, energy: 0, observedAt: new Date(now + 30_000).toISOString() }));
    const stop = watchSnapshots(firstLife.parseCapture, state => states.push(state), fetcher);
    await vi.advanceTimersByTimeAsync(0);
    expect(states.at(-1)).toEqual({ availability: 'ready', snapshot: firstLife.parseCapture(valid, now) });
    expect(fetcher).toHaveBeenCalledWith('/observations/latest.json', expect.objectContaining({ method: 'GET', cache: 'no-store', credentials: 'omit', redirect: 'error' }));
    await vi.advanceTimersByTimeAsync(14_999);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(states.at(-1)).toEqual({ availability: 'unavailable', snapshot: firstLife.parseCapture(valid, now) });
    await vi.advanceTimersByTimeAsync(15_000);
    expect(states.at(-1)?.snapshot?.values.find(value => value.id === 'energy')?.value).toBe(0);
    expect(states.at(-1)?.availability).toBe('ready');
    stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it('does not overlap pending fetches and fences a response after stop', async () => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    let resolve!: (value: Response) => void;
    const fetcher = vi.fn<typeof fetch>(() => new Promise(done => { resolve = done; }));
    const update = vi.fn();
    const stop = watchSnapshots(firstLife.parseCapture, update, fetcher);
    await vi.advanceTimersByTimeAsync(45_000);
    expect(fetcher).toHaveBeenCalledTimes(1);
    stop();
    expect(fetcher.mock.calls[0]![1]!.signal!.aborted).toBe(true);
    resolve(response(valid));
    await vi.advanceTimersByTimeAsync(0);
    expect(update).toHaveBeenCalledTimes(1);
  });
  it('turns a request deadline into unavailable and can recover next tick', async () => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    const fetcher = vi.fn<typeof fetch>().mockImplementationOnce((_url, options) => new Promise((_resolve, reject) => {
      options!.signal!.addEventListener('abort', () => reject(new Error('aborted')));
    })).mockResolvedValue(response(valid));
    const update = vi.fn();
    const stop = watchSnapshots(firstLife.parseCapture, update, fetcher);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(update).toHaveBeenLastCalledWith({ snapshot: null, availability: 'unavailable' });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(update).toHaveBeenLastCalledWith({ snapshot: firstLife.parseCapture(valid, now), availability: 'ready' });
    stop();
  });
  it.each([response({ ...valid, secret: 'refused' }), { ok: false }, { ok: true, json: async () => { throw new Error('not json'); } }])('refuses malformed or unsuccessful responses', async bad => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    const update = vi.fn();
    const stop = watchSnapshots(firstLife.parseCapture, update, vi.fn<typeof fetch>().mockResolvedValue(bad as Response));
    await vi.advanceTimersByTimeAsync(0);
    expect(update).toHaveBeenLastCalledWith({ snapshot: null, availability: 'unavailable' });
    stop();
  });
});
