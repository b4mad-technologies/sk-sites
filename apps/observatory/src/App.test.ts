import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import Workspace from './observer/Workspace.svelte';
import { format, indexWorld, project, readWorld } from './world/model';
import type { Observation } from './observer/source';

const sample = (): Observation => ({
  name: 'Orbital workshop', origin: 'file', collections: ['places', 'instances', 'definitions', 'records'],
  subjects: [
    { key: 'room', kind: 'place_nodes', collection: 'places', label: 'Dock', description: 'An orbital workshop.', fields: { pressure: 9 }, record: { node_id: 'dock', pressure: 9 }, tags: [] },
    { key: 'drone', kind: 'entities', collection: 'instances', label: 'Repair drone', description: 'An authored maintenance body.', fields: { temperature: 42, online: false }, record: { entity_key: 'drone', temperature: 42, online: false }, tags: ['maintenance'] },
    { key: 'odd', kind: 'custom_measurements', collection: 'records', label: 'Unfamiliar sensor', fields: { exact: 9223372036854775807n }, record: { exact: 9223372036854775807n }, tags: [] },
  ],
  relations: [{ from: 'drone', to: 'room', label: 'source_declared_relation' }], coverage: [], clock: [], partial: false,
});
const props = () => ({ observation: sample(), source: 'file' as const, sourceName: 'workshop.toml', loading: false, error: '',
  connectionState: { status: 'disconnected' as const, frame: null },
  onFile: vi.fn(), onExample: vi.fn(), onConnect: vi.fn(), onDisconnect: vi.fn(), onReconnect: vi.fn(),
});
afterEach(cleanup);

it('uses supplied collection labels, prose, properties and directed relationships without a game connection', async () => {
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  render(Workspace, props());
  const inspector = within(screen.getByRole('complementary', { name: 'Selection' }));
  expect(inspector.getByRole('heading', { name: 'Repair drone' })).toBeTruthy();
  expect(inspector.getByText('An authored maintenance body.')).toBeTruthy();
  expect(inspector.getByText('42')).toBeTruthy();
  expect(inspector.getByText('false')).toBeTruthy();
  await fireEvent.click(inspector.getByRole('button', { name: /source declared relation Dock/ }));
  expect(inspector.getByRole('heading', { name: 'Dock' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
  expect(screen.queryByText('Energy')).toBeNull();
  expect(fetcher).not.toHaveBeenCalled(); vi.unstubAllGlobals();
});

it('searches unknown record kinds and preserves exact integers in the raw view', async () => {
  render(Workspace, props());
  await fireEvent.input(screen.getByRole('searchbox', { name: 'Search the source' }), { target: { value: '9223372036854775807' } });
  await fireEvent.click(screen.getByRole('button', { name: /custom measurements Unfamiliar sensor/ }));
  await fireEvent.click(screen.getByRole('button', { name: 'Record' }));
  expect(screen.getByText(/"exact": "9223372036854775807"/)).toBeTruthy();
});

it('clears stale source-local selection and shows unavailable live data without relabelling a file', async () => {
  const { rerender } = render(Workspace, props());
  await rerender({ ...props(), observation: undefined, source: 'live', connectionState: { status: 'unavailable', frame: null, reason: 'connection' } });
  expect(screen.queryByText('Repair drone')).toBeNull();
  expect(screen.getByText(/World data is unavailable/)).toBeTruthy();
  expect(screen.getByText('No coverage available.')).toBeTruthy();
});

it('keeps an absent map source explicit instead of inventing spatial geometry', async () => {
  render(Workspace, props());
  await fireEvent.click(screen.getByRole('button', { name: 'Map' }));
  expect(screen.getByRole('heading', { name: 'No map source configured' })).toBeTruthy();
});

it('keeps unplaced actors in records and large integers exact', () => {
  const w = readWorld('[[bundles]]\nbundle_id="my"\n[[actors]]\nentity_key="my/b"\nname="B"\n[[unfamiliar]]\nvalue=9223372036854775807');
  expect(w.placeFor(w.actors[0]!)).toBeUndefined();
  expect(format(w.entries)).toContain('9223372036854775807');
  expect(() => readWorld('bad')).toThrow();
  expect(indexWorld({ actors: [] }, 'empty').entries).toEqual([]);
});

it('fits real coordinates and omits unpositioned nodes', () => {
  const nodes = indexWorld({ place_nodes: [
    { node_id: 'a', pos_x: -1, pos_y: 2 }, { node_id: 'b', pos_x: 1, pos_y: 2 },
    { node_id: 'c', pos_x: 0, pos_y: 0, pos_present: false },
  ] }, 'world').places;
  expect([...project(nodes)]).toEqual([['a', { x: 18, y: 50 }], ['b', { x: 82, y: 50 }]]);
});
