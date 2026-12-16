import { afterEach, expect, test, vi } from 'vitest';
import type { connect, SpellkaveSession } from '@spellkave/world-client';
import { createWorldConnection, type ConnectionState } from './connection';

const target = { url: 'http://127.0.0.1:46221', db: 'test-world' };
const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
function fixture(populated = true) {
  const table = (values: object[] = []) => ({ values, iter() { return this.values; } });
  const db = {
    actor: table(populated ? [{ actorId: 99n, currentBody: 7n, name: 'Cell' }] : []),
    entity: table(),
    actorSpatialLocation: table(populated ? [{ entityId: 7n, placeNodeId: 'pool' }] : []),
    placeGraphDefinition: table(),
    placeNode: table(populated ? [{ nodeId: 'pool', placeGraphId: 'graph' }] : []),
    placeEdge: table(), objectState: table(),
    worldTime: table(populated ? [{ id: 0, tick: 42n, lastTickAt: { microsSinceUnixEpoch: 123n } }] : []),
  };
  const disconnect = vi.fn();
  const session = { conn: { db }, ready: Promise.resolve(), disconnect } as unknown as SpellkaveSession;
  let hooks: Parameters<typeof connect>[1];
  const open = vi.fn<typeof connect>(async (options, callbacks) => {
    expect(options.token).toBeNull();
    expect(options.connectedActorId).toBe('0');
    expect(options.shapeCheck).toBe('strict');
    expect(options.readerManifests?.[0]?.requiredTables).toEqual([
      'actor', 'entity', 'actor_spatial_location', 'place_graph_definition', 'place_node', 'place_edge', 'object_state',
    ]);
    hooks = callbacks;
    return session;
  });
  return { db, session, disconnect, open, hooks: () => hooks };
}
afterEach(() => vi.useRealTimers());

test('idle construction, immediate subscription, complete empty coverage and explicit lifecycle', async () => {
  const f = fixture(false);
  const c = createWorldConnection(target, { open: f.open });
  const listener = vi.fn();
  const unsubscribe = c.subscribe(listener);
  expect(listener).toHaveBeenLastCalledWith({ status: 'disconnected', frame: null });
  expect(f.open).not.toHaveBeenCalled();
  c.connect(); c.connect();
  expect(c.snapshot().status).toBe('connecting');
  await flush();
  const s = c.snapshot();
  expect(s.status).toBe('ready');
  if (s.status !== 'ready') throw new Error('not ready');
  expect(s.frame.world.entries).toEqual([]);
  expect(Object.keys(s.frame.coverage)).toHaveLength(8);
  expect(Object.values(s.frame.coverage).every((source) => source.rows === 0)).toBe(true);
  expect(s.frame.clock).toEqual([]);
  expect(f.open).toHaveBeenCalledOnce();
  unsubscribe();
  const calls = listener.mock.calls.length;
  c.stop(); c.stop();
  expect(listener).toHaveBeenCalledTimes(calls);
  expect(f.disconnect).toHaveBeenCalledOnce();
  expect(c.snapshot()).toEqual({ status: 'disconnected', frame: null });
});

test('populated frame uses stable keys, exact clock, and admitted locations only', async () => {
  const f = fixture();
  const c = createWorldConnection(target, { open: f.open });
  c.connect(); await flush();
  const s = c.snapshot();
  if (s.status !== 'ready') throw new Error('not ready');
  expect(s.frame.actors).toEqual([{
    key: 'actors/99', actorId: '99', entityId: '7', placeNodeId: 'pool', placeKey: 'place_nodes/pool',
  }]);
  expect(s.frame.places).toEqual([{ key: 'place_nodes/pool', nodeId: 'pool', graphId: 'graph' }]);
  expect(s.frame.clock).toEqual([{ id: '0', tick: '42', lastTickAtMicros: '123' }]);
  expect(s.frame.coverage.actors).toEqual({ table: 'actor', rows: 1 });
  f.db.actor.values.unshift({ actorId: 1n, currentBody: 0n, name: 'Observer' });
  f.db.actorSpatialLocation.values = [];
  f.db.placeNode.values = [];
  f.hooks().onUpdate('actor'); f.hooks().onUpdate('place_node');
  await flush();
  const next = c.snapshot();
  if (next.status !== 'ready') throw new Error('not ready');
  expect(next.frame.actors[1]).toEqual({
    key: 'actors/99', actorId: '99', entityId: '7', placeNodeId: null, placeKey: null,
  });
  expect(next.frame.actors[0]?.entityId).toBeNull();
  expect(next.frame.places).toEqual([]);
  c.stop();
});

test('reconnect discards queued updates and stale hooks, replaces session once', async () => {
  const first = fixture(), second = fixture(false);
  const open: typeof connect = vi.fn().mockImplementationOnce(first.open).mockImplementationOnce(second.open);
  const c = createWorldConnection(target, { open });
  c.connect(); await flush();
  first.hooks().onUpdate();
  c.reconnect();
  expect(c.snapshot()).toEqual({ status: 'connecting', frame: null });
  first.hooks().onError(new Error('old error'));
  first.hooks().onDisconnect(undefined);
  await flush();
  expect(first.disconnect).toHaveBeenCalledOnce();
  const s = c.snapshot();
  expect(s.status === 'ready' && s.frame.world.actors.length).toBe(0);
  second.hooks().onDisconnect(undefined);
  expect(c.snapshot()).toEqual({ status: 'disconnected', frame: null });
  expect(second.disconnect).toHaveBeenCalledOnce();
  c.stop();
});

test('timeout clears pending readiness, late session is disposed, manual retry succeeds', async () => {
  vi.useFakeTimers();
  const late = fixture(), next = fixture(false);
  let resolve!: (session: SpellkaveSession) => void;
  const open: typeof connect = vi.fn().mockImplementationOnce(() => new Promise((r) => { resolve = r; }))
    .mockImplementationOnce(next.open);
  const c = createWorldConnection(target, { open, timeoutMs: 10 });
  c.connect(); await flush();
  await vi.advanceTimersByTimeAsync(10);
  expect(c.snapshot()).toEqual({ status: 'unavailable', frame: null, reason: 'timeout' });
  c.reconnect();
  resolve(late.session);
  await flush();
  expect(late.disconnect).toHaveBeenCalledOnce();
  expect(c.snapshot().status).toBe('ready');
  c.stop();
  expect(vi.getTimerCount()).toBe(0);
});

test('waits for subscription apply and disposes pending readiness on stop', async () => {
  const f = fixture();
  let applied!: () => void;
  f.session.ready = new Promise((resolve) => { applied = resolve; });
  const c = createWorldConnection(target, { open: f.open });
  c.connect(); await flush();
  f.hooks().onUpdate(); await flush();
  expect(c.snapshot().status).toBe('connecting');
  c.stop(); applied(); await flush();
  expect(c.snapshot().status).toBe('disconnected');
  expect(f.disconnect).toHaveBeenCalledOnce();
});

test('open/readiness errors and projection failures clear frame without raw error disclosure', async () => {
  for (const mode of ['open', 'ready', 'projection'] as const) {
    const f = fixture();
    if (mode === 'ready') f.session.ready = Promise.reject(new Error('sensitive'));
    if (mode === 'projection') f.db.actor.iter = () => { throw new Error('sensitive'); };
    const open = mode === 'open' ? (() => { throw new Error('sensitive'); }) as typeof connect : f.open;
    const c = createWorldConnection(target, { open });
    c.connect(); await flush();
    expect(c.snapshot()).toEqual({ status: 'unavailable', frame: null,
      reason: mode === 'projection' ? 'projection' : 'connection' });
    expect(f.disconnect).toHaveBeenCalledTimes(mode === 'open' ? 0 : 1);
    c.stop();
  }
});

test('listener can stop during connecting without opening transport', async () => {
  const f = fixture();
  const c = createWorldConnection(target, { open: f.open });
  const states: ConnectionState[] = [];
  c.subscribe((state) => { states.push(state); if (state.status === 'connecting') c.stop(); });
  c.connect(); await flush();
  expect(f.open).not.toHaveBeenCalled();
  expect(states.map((state) => state.status)).toEqual(['disconnected', 'connecting', 'disconnected']);
});
