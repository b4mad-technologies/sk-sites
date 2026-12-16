import { afterEach, expect, test, vi } from 'vitest';
import type { PublicFrame, PublicReader } from '@spellkave/world-client';
import { createPublicConnection } from './public-connection';

const target = { url: 'https://world.example', db: 'world' };
const north = { id: 'north', name: 'North', graphs: ['north'], actors: true, states: [], clock: false };
const south = { ...north, id: 'south', name: 'South', graphs: ['south'] };
function frame(reader: string): PublicFrame {
  return { version: 1, reader, rows: {
    actors: [{ actor_id: '13', name: reader, current_body: '7' }], entities: [{ entity_id: '7', name: 'body' }],
    place_nodes: [{ node_id: 'bed', place_graph_id: reader, display_name: 'Garden' }],
    actor_spatial_locations: [{ entity_id: '7', place_node_id: 'bed' }],
    object_state: [], place_edges: [], place_graphs: [], world_time: [],
  } };
}
afterEach(() => vi.useRealTimers());

test('multiple public scopes require selection, stop and reconnect discard late answers', async () => {
  vi.useFakeTimers();
  let release!: (v: PublicFrame) => void;
  const api = { discover: vi.fn(async () => [north, south]), read: vi.fn(async (id: string) => frame(id))
    .mockImplementationOnce(() => new Promise(resolve => { release = resolve; })) };
  const connection = createPublicConnection(target, api);
  expect(api.discover).not.toHaveBeenCalled();
  connection.connect();
  await vi.advanceTimersByTimeAsync(0);
  expect(connection.snapshot().status).toBe('choose');
  connection.select?.('unknown');
  expect(api.read).not.toHaveBeenCalled();
  connection.select?.('north');
  connection.select?.('south');
  await vi.advanceTimersByTimeAsync(0);
  release(frame('north'));
  await vi.advanceTimersByTimeAsync(0);
  expect(connection.snapshot().frame?.world.actors[0]?.label).toBe('south');
  expect(connection.snapshot().frame?.actors[0]?.placeKey).toBe('place_nodes/bed');
  connection.reconnect();
  expect(connection.snapshot().frame).toBeNull();
  await vi.advanceTimersByTimeAsync(0);
  expect(connection.snapshot().status).toBe('choose');
  connection.stop();
  await vi.advanceTimersByTimeAsync(30000);
  expect(connection.snapshot().status).toBe('disconnected');
  expect(api.read).toHaveBeenCalledTimes(2);
});

test('one scope opens automatically, a revoked reader loses its rows, an empty list stays closed', async () => {
  vi.useFakeTimers();
  const api = { discover: vi.fn(async (): Promise<PublicReader[]> => [north]),
    read: vi.fn(async (id: string) => frame(id)) };
  const connection = createPublicConnection(target, api);
  connection.connect();
  await vi.advanceTimersByTimeAsync(0);
  expect(connection.snapshot().status).toBe('ready');
  api.read.mockRejectedValueOnce(new Error('unavailable'));
  await vi.advanceTimersByTimeAsync(3000);
  expect(connection.snapshot()).toMatchObject({ status: 'unavailable', frame: null });
  api.discover.mockResolvedValueOnce([]);
  connection.reconnect();
  await vi.advanceTimersByTimeAsync(0);
  expect(connection.snapshot().status).toBe('closed');
  connection.stop();
});

test('presents new families and nested fields from the SDK without local registration', async () => {
  const { observeFrame, searchSubjects } = await import('../observer/source');
  vi.useFakeTimers();
  const response = frame(north.id);
  const row = { detail: { sample: '9007199254740993', values: [0, false, null] } };
  response.rows.air_samples = [row];
  response.rows.empty_family = [];
  const connection = createPublicConnection(target, {
    discover: async () => [north], read: async () => response,
  });
  connection.connect();
  await vi.advanceTimersByTimeAsync(0);
  const observation = observeFrame(connection.snapshot().frame!);
  expect(searchSubjects(observation.subjects, '9007199254740993')).toMatchObject([
    { kind: 'air_samples', record: row, fields: row },
  ]);
  expect(observation.coverage).toContainEqual(expect.objectContaining({ family: 'empty_family', state: '0 received rows' }));
  connection.stop();
});
