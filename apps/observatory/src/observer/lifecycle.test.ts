import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import App from '../App.svelte';
import { observeManifest, type Observation } from './source';

vi.mock('./source', async (original) => ({
  ...await original<typeof import('./source')>(), observeManifest: vi.fn(),
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
const observation = (name: string): Observation => ({
  name, origin: 'file', subjects: [], relations: [], collections: [], coverage: [], clock: [], partial: false,
});

test('an invalid newer import fences an older asynchronous import and retains the displayed source', async () => {
  let complete!: (result: Observation) => void;
  const pending = new Promise<Observation>(resolve => complete = resolve);
  vi.mocked(observeManifest).mockImplementation(async (text) => text === 'pending' ? pending : observation('Existing source'));
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const { container } = render(App);
  await screen.findByRole('heading', { name: 'Existing source', level: 1 });
  const input = container.querySelector('input[type=file]')!;
  await fireEvent.change(input, { target: { files: [{ size: 7, name: 'older.toml', text: async () => 'pending' }] } });
  await waitFor(() => expect(observeManifest).toHaveBeenCalledWith('pending', 'older.toml'));
  await fireEvent.change(input, { target: { files: [{ size: 2_000_001, name: 'oversized.toml' }] } });
  expect(screen.getByRole('alert').textContent).toContain('previous source is retained');
  complete(observation('Obsolete source'));
  await pending; await Promise.resolve(); await tick();
  expect(screen.getByRole('heading', { name: 'Existing source', level: 1 })).toBeTruthy();
  expect(screen.queryByText('Obsolete source')).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
});
