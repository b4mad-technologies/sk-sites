import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, expect, test, vi } from 'vitest';
import App from '../App.svelte';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

function setup(db: string, fetcher = vi.fn()) {
  vi.stubEnv('VITE_OBSERVER_URL', 'https://world.example');
  vi.stubEnv('VITE_OBSERVER_DB', db);
  vi.stubEnv('VITE_OBSERVER_PUBLIC_READERS', '1');
  vi.stubGlobal('fetch', fetcher);
  render(App);
  return fetcher;
}

test('no target shows a configuration state without a file or a request', () => {
  const fetcher = setup('');
  expect(screen.getByText('No world configured')).toBeTruthy();
  expect(screen.queryByText(/Bundled example|Open manifest|Return to file|Choose a source/)).toBeNull();
  expect(document.querySelector('input[type=file]')).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
});

test('public discovery starts on mount and retries without a file fallback', async () => {
  const fetcher = setup('garden', vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({ version: 1, readers: [] })));
  await screen.findByText('World data is unavailable');
  expect(screen.queryByText(/First Cell|Return to file|Choose a source/)).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Reconnect' }));
  await screen.findByText('No public views available');
  expect(fetcher).toHaveBeenCalledTimes(2);
});

test('a visitor chooses between published views before the first read', async () => {
  const readers = ['north', 'south'].map(id => ({ id, name: 'Garden', graphs: [id], actors: true, states: [], clock: false }));
  const fetcher = setup('garden', vi.fn().mockResolvedValueOnce(Response.json({ version: 1, readers }))
    .mockRejectedValueOnce(new Error('offline')));
  await screen.findByText('Choose a public view');
  expect(fetcher).toHaveBeenCalledTimes(1);
  await fireEvent.click(screen.getByRole('button', { name: /Garden · south/ }));
  await screen.findByText('World data is unavailable');
  expect(fetcher.mock.calls[1]?.[0]).toContain('?reader=south');
});

test('a pinned database keeps its full discovery address and expandable identity behind a display name', async () => {
  const identity = 'ab12'.repeat(16);
  vi.stubEnv('VITE_OBSERVER_LABEL', 'Public garden');
  const fetcher = setup(identity, vi.fn().mockRejectedValueOnce(new Error('offline')));
  await screen.findByText('World data is unavailable');
  const summary = document.querySelector('.observer-world summary')!;
  expect(summary.textContent).toContain('Public garden');
  await fireEvent.click(summary);
  expect(document.querySelector('.observer-world[open] code')?.textContent).toBe(identity);
  expect(fetcher.mock.calls[0]?.[0]).toBe('https://world.example/v1/database/' + identity + '/route/public-readers');
});
