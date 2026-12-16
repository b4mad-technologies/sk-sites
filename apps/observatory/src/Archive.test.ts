import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import App from './Archive.svelte';

const now = Date.parse('2026-12-15T21:59:03.123Z');
const snapshot = { schema: 1, observedAt: new Date(now).toISOString(), actors: 1, places: 1, energy: 1 };
const response = (value: unknown) => ({ ok: true, json: async () => value }) as Response;
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('defaults to offline replay and selects all five recorded moments', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  render(App);
  expect(screen.queryByRole('button', { name: 'View local snapshots' })).toBeNull();
  expect(screen.getByText('Recorded', { exact: true })).toBeTruthy();
  for (const [label, title] of [
    ['Empty world', 'Before there was a pool.'], ['First cell', 'A small beginning.'],
    ['First meal', 'A meal became a change.'], ['Meal refused', 'Full means full.'], ['Pool check', 'Still here. Still full.'],
  ]) {
    const button = screen.getByRole('button', { name: new RegExp(label!) });
    await fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
  }
  await fireEvent.click(screen.getByRole('button', { name: /Empty world/ }));
  expect(screen.getByRole('img', { name: 'An empty field of view' })).toBeTruthy();
  expect(screen.getByText('No cell recorded')).toBeTruthy();
  expect(fetcher).not.toHaveBeenCalled();
});

it('requires a viewer click even when local preview is enabled', () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  render(App, { localEnabled: true });
  expect(screen.getByRole('button', { name: 'View local snapshots' }).getAttribute('aria-pressed')).toBe('false');
  expect(fetcher).not.toHaveBeenCalled();
});

it('shows fresh, stale, last known, recovery and replay with capture provenance', async () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response(snapshot));
  vi.stubGlobal('fetch', fetcher);
  render(App, { localEnabled: true });
  await fireEvent.click(screen.getByRole('button', { name: 'View local snapshots' }));
  await vi.advanceTimersByTimeAsync(0);
  expect(screen.getByText('Fresh', { exact: true })).toBeTruthy();
  expect(screen.getByText(`Captured ${snapshot.observedAt}`)).toBeTruthy();
  await vi.advanceTimersByTimeAsync(91_000);
  expect(screen.getByText('Stale', { exact: true })).toBeTruthy();
  fetcher.mockRejectedValue(new Error('offline'));
  await vi.advanceTimersByTimeAsync(14_000);
  expect(screen.getByText('Last known', { exact: true })).toBeTruthy();
  expect(screen.getByText(`Captured ${snapshot.observedAt}`)).toBeTruthy();
  fetcher.mockResolvedValue(response({ ...snapshot, energy: 0, observedAt: new Date(now + 120_000).toISOString() }));
  await vi.advanceTimersByTimeAsync(15_000);
  expect(screen.getByText('Fresh', { exact: true })).toBeTruthy();
  expect(screen.getByText('Empty reserve')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: /First meal/ }));
  expect(screen.getByText('Recorded', { exact: true })).toBeTruthy();
  expect(screen.getByText('Full reserve')).toBeTruthy();
  const calls = fetcher.mock.calls.length;
  await vi.advanceTimersByTimeAsync(30_000);
  expect(fetcher).toHaveBeenCalledTimes(calls);
});

it('labels unavailable data and its recorded fallback, then recovers', async () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(response({ ...snapshot, actors: 0 })).mockResolvedValue(response(snapshot));
  vi.stubGlobal('fetch', fetcher);
  render(App, { localEnabled: true });
  await fireEvent.click(screen.getByRole('button', { name: 'View local snapshots' }));
  await vi.advanceTimersByTimeAsync(0);
  expect(screen.getByText('Unavailable', { exact: true })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Recorded readout' })).toBeTruthy();
  expect(screen.getByText(/Showing recorded observation 5/)).toBeTruthy();
  await vi.advanceTimersByTimeAsync(15_000);
  expect(screen.getByText('Fresh', { exact: true })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Local readout' })).toBeTruthy();
});

it('keeps the original capture and stale age when the bridge returns 503 stale', async () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(response(snapshot)).mockResolvedValue({
    ok: false, status: 503, json: async () => ({ error: 'stale' }),
  } as Response);
  vi.stubGlobal('fetch', fetcher);
  render(App, { localEnabled: true });
  await fireEvent.click(screen.getByRole('button', { name: 'View local snapshots' }));
  await vi.advanceTimersByTimeAsync(91_000);
  expect(screen.getByText('Last known', { exact: true })).toBeTruthy();
  expect(screen.getByText(`Captured ${snapshot.observedAt}`)).toBeTruthy();
  expect(screen.getByText('Capture age: 1m 31s ago · stale')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Local readout' })).toBeTruthy();
});

it('requires explicit public selection, rejects HTML, and stops reads on replay', async () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('<!doctype html><title>Fallback</title>', {headers: {'Content-Type': 'text/html'}}));
  vi.stubGlobal('fetch', fetcher);
  render(App, {publicLiveEnabled: true});
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetcher).not.toHaveBeenCalled();
  await fireEvent.click(screen.getByRole('button', {name: 'View live snapshots'}));
  await vi.advanceTimersByTimeAsync(0);
  expect(screen.getByText('Unavailable', {exact: true})).toBeTruthy();
  expect(screen.getByText(/Showing recorded observation 5/)).toBeTruthy();
  fetcher.mockResolvedValue(response({...snapshot, observedAt: new Date(Date.now()).toISOString()}));
  await vi.advanceTimersByTimeAsync(15_000);
  expect(screen.getByRole('heading', {name: 'Live readout'})).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', {name: /First meal/}));
  const count = fetcher.mock.calls.length;
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetcher).toHaveBeenCalledTimes(count);
});
