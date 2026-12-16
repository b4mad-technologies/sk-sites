import Atlas from './world/Atlas.svelte';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App.svelte';
import { format, indexWorld, project, readWorld } from './world/model';
import schema from './world/catalogue.json';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('opens an authored map and follows the state link without dispatching a request', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(App);
  expect(screen.getByRole('heading', { name: 'First Cell' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^Connect to / })).toBeNull();
  const inspector = within(screen.getByRole('region', { name: 'Selected record' }));
  await fireEvent.click(inspector.getByRole('button', { name: /object state first_cell\/energy/ }));
  expect(inspector.getByText('value_int')).toBeTruthy();
  expect(inspector.getByText('0')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
  expect(screen.getByText('150%')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
  expect(screen.getByText('Recorded', { exact: true })).toBeTruthy();
  expect(fetcher).not.toHaveBeenCalled();
});

it('indexes the entire documented release and searches column names', async () => {
  const ids = schema.entries.map((e) => e.kind + '/' + e.id);
  expect(new Set(ids).size).toBe(223);
  expect(schema.entries.flatMap((e) => e.columns)).toHaveLength(1491);
  expect(schema.entries.filter((e) => e.scope === 'Caller view')).toHaveLength(121);
  render(App);
  await fireEvent.click(screen.getByRole('button', { name: 'Schema' }));
  await fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'current_body' } });
  expect(screen.getByText('actor', { exact: true })).toBeTruthy();
  expect(screen.getAllByText('current_body: U64').length).toBeGreaterThan(0);
});

it('keeps unplaced actors in records and large integers exact', () => {
  const w = readWorld(
    '[[bundles]]\nbundle_id="my"\n[[actors]]\nentity_key="my/b"\nname="B"\n[[unfamiliar]]\nvalue=9223372036854775807',
  );
  expect(w.placeFor(w.actors[0]!)).toBeUndefined();
  expect(format(w.entries)).toContain('9223372036854775807');
  expect(() => readWorld('bad')).toThrow();
  expect(() => readWorld('a=1')).toThrow();
  expect(indexWorld({ actors: [] }, 'empty').entries).toEqual([]);
});

it('fits real coordinates and omits unpositioned nodes', () => {
  const nodes = indexWorld(
    {
      place_nodes: [
        { node_id: 'a', pos_x: -1, pos_y: 2 },
        { node_id: 'b', pos_x: 1, pos_y: 2 },
        { node_id: 'c', pos_x: 0, pos_y: 0, pos_present: false },
      ],
    },
    'world',
  ).places;
  expect([...project(nodes)]).toEqual([
    ['a', { x: 18, y: 50 }],
    ['b', { x: 82, y: 50 }],
  ]);
  expect(project(nodes.slice(0, 1)).get('a')).toEqual({ x: 50, y: 50 });
});

it('keeps the previous file after an invalid import', async () => {
  const { container } = render(App);
  const input = container.querySelector('input[type=file]')!;
  await fireEvent.change(input, { target: { files: [{ size: 2_000_001 }] } });
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'First Cell' })).toBeTruthy();
});

it('distinguishes an unlocated live actor from authored positions', () => {
  const world = indexWorld(
    {
      actors: [{ actor_id: 8n, name: 'Visitor', entity_key: '5' }],
      entities: [{ entity_id: 5n, name: 'Body', entity_key: '5' }],
      world_time: [{ tick: 28n }],
    },
    'Example',
    true,
  );
  render(Atlas, { world, connected: true });
  expect(screen.getByText(/Tick 28/)).toBeTruthy();
  expect(screen.getByText('actor_spatial_location').parentElement?.textContent).toMatch(/0$/);
  expect(screen.getByText('actor').parentElement?.textContent).toMatch(/1$/);
  expect(screen.getByText('No visible place nodes')).toBeTruthy();
  expect(screen.queryByText('Pool')).toBeNull();
});

it('preserves selected live record IDs when the server reorders rows', () => {
  const actor = { actor_id: 88n, name: 'Visitor' };
  const previous = indexWorld({ actors: [actor] }, 'Sample', true);
  const updated = indexWorld({ actors: [{ actor_id: 2n }, actor] }, 'Sample', true);
  expect(updated.actors[1]?.key).toBe(previous.actors[0]?.key);
});
