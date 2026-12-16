import { connect, type projectPublicFrame, type PublicReader } from '@spellkave/world-client';
import { sources } from './coverage';
import { projectSession } from './projection';
import type { World } from './model';

export type WorldTarget = Readonly<{ url: string; db: string }>;
export type Source = keyof typeof sources;
export type SourceCoverage = {
  readonly [Kind in Source]: Readonly<{ table: (typeof sources)[Kind]; rows: number }>;
};
export type ActorReference = Readonly<{
  key: string;
  actorId: string;
  entityId: string | null;
  placeNodeId: string | null;
  placeKey: string | null;
}>;
export type PlaceReference = Readonly<{ key: string; nodeId: string; graphId: string }>;
export type PublicProjection = ReturnType<typeof projectPublicFrame>;
export type WorldFrame = PublicProjection | Readonly<{
  world: World;
  coverage: SourceCoverage;
  /** Received clock rows only. Empty means unavailable, never an inferred tick. */
  clock: readonly Readonly<{ id: string; tick: string; lastTickAtMicros: string }>[];
  actors: readonly ActorReference[];
  places: readonly PlaceReference[];
}>;
export type ConnectionState = (
  | Readonly<{ status: 'disconnected' | 'connecting'; frame: null }>
  | Readonly<{ status: 'unavailable'; frame: null; reason: 'timeout' | 'connection' | 'projection' }>
  | Readonly<{ status: 'ready'; frame: WorldFrame }>
  | Readonly<{ status: 'choose' | 'closed'; frame: null }>
) & { readers?: readonly PublicReader[]; selected?: string };
export interface WorldConnection {
  snapshot(): ConnectionState;
  /** Immediately delivers the current state; returned function removes the listener. */
  subscribe(listener: (state: ConnectionState) => void): () => void;
  connect(): void;
  reconnect(): void;
  select?(id: string): void;
  stop(): void;
}

function frame(session: Parameters<typeof projectSession>[0], name: string): WorldFrame {
  const world = projectSession(session, name);
  return worldFrame(world, Array.from(session.conn.db.worldTime.iter(), (row) => ({
    id: String(row.id), tick: String(row.tick),
    lastTickAtMicros: String(row.lastTickAt.microsSinceUnixEpoch),
  })));
}

export function worldFrame(world: World, clock: WorldFrame['clock']): WorldFrame {
  const coverage = Object.fromEntries(Object.entries(sources).map(([kind, table]) => [kind, {
    table, rows: world.entries.filter((entry) => entry.kind === kind).length,
  }])) as SourceCoverage;
  const places = world.places.map((place) => ({
    key: place.key, nodeId: String(place.row.node_id), graphId: String(place.row.place_graph_id),
  }));
  return {
    world, coverage, places,
    actors: world.actors.map((actor) => {
      const placeNodeId = world.placeFor(actor) || null;
      return {
        key: actor.key, actorId: String(actor.row.actor_id),
        entityId: typeof actor.row.entity_key === 'string' ? actor.row.entity_key : null,
        placeNodeId, placeKey: places.find((place) => place.nodeId === placeNodeId)?.key ?? null,
      };
    }),
    clock,
  };
}

/** A single anonymous, read-only SDK session. Construction performs no I/O. */
export function createWorldConnection(
  target: WorldTarget,
  { open = connect, timeoutMs = 15_000 }: { open?: typeof connect; timeoutMs?: number } = {},
): WorldConnection {
  // Copy the target so caller mutation cannot redirect a reconnect.
  const endpoint = { url: target.url, db: target.db };
  let state: ConnectionState = { status: 'disconnected', frame: null };
  const listeners = new Set<(state: ConnectionState) => void>();
  let generation = 0;
  let release = () => {};
  const publish = (next: ConnectionState) => {
    state = next;
    for (const listener of [...listeners]) {
      if (state !== next) break; // A listener may stop or reconnect.
      listener(next);
    }
  };
  const cancel = () => {
    generation++;
    const previous = release;
    release = () => {};
    previous();
  };
  function start() {
    cancel();
    const attempt = generation;
    let session: Awaited<ReturnType<typeof connect>> | undefined;
    let ready = false;
    let queued = false;
    const current = () => generation === attempt;
    const fail = (reason: 'timeout' | 'connection' | 'projection', disconnected = false) => {
      if (!current()) return;
      cancel();
      publish(disconnected ? { status: 'disconnected', frame: null } : {
        status: 'unavailable', frame: null, reason,
      });
    };
    const deadline = setTimeout(() => fail('timeout'), timeoutMs);
    release = () => {
      clearTimeout(deadline);
      session?.disconnect();
    };
    const update = () => {
      if (!current() || !ready || queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (!current() || !session) return;
        let next: WorldFrame;
        try { next = frame(session, endpoint.db); }
        catch { fail('projection'); return; }
        publish({ status: 'ready', frame: next });
      });
    };
    publish({ status: 'connecting', frame: null });
    if (!current()) return;
    // Promise boundary also catches a synchronous connector failure.
    void Promise.resolve().then(() => {
      if (!current()) return;
      return open({
        ...endpoint, token: null, connectedActorId: '0', shapeCheck: 'strict',
        readerManifests: [{ requiredTables: Object.values(sources).filter((id) => id !== 'world_time') }],
      }, {
        onError: () => fail('connection'),
        onDisconnect: () => fail('connection', ready),
        onUpdate: update,
      });
    }).then(async (opened) => {
      if (!opened) return;
      // Attach rejection handling even when an obsolete session arrives late.
      const applied = opened.ready;
      if (!current()) {
        void applied.catch(() => {});
        opened.disconnect();
        return;
      }
      session = opened;
      await applied;
      if (!current()) return;
      clearTimeout(deadline);
      ready = true;
      update();
    }).catch(() => fail('connection'));
  }
  return {
    snapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
      return () => { listeners.delete(listener); };
    },
    connect() {
      if (state.status !== 'connecting' && state.status !== 'ready') start();
    },
    reconnect: start,
    stop() {
      cancel();
      publish({ status: 'disconnected', frame: null });
    },
  };
}
