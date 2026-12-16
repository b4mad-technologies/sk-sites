import { connect, type SpellkaveSession } from '@spellkave/world-client';
import { indexWorld, type World } from './model';

export function localTarget(url?: string, db?: string) {
  if (
    !url ||
    !db ||
    !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(url) ||
    Number(url.split(':').pop()) > 65535 ||
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(db)
  )
    return;
  return { url, db };
}

function projectSession(session: SpellkaveSession, name: string) {
  const db = session.conn.db;
  const rows = <T>(source: { iter(): Iterable<T> }) => Array.from(source.iter());
  return indexWorld(
    {
      actors: rows(db.actor).map((a) => ({
        actor_id: a.actorId,
        name: a.name,
        entity_key: String(a.currentBody),
        description: a.description,
      })),
      entities: rows(db.entity).map((e) => ({
        entity_key: String(e.entityId),
        name: e.name,
        kind: e.kind,
        quantity: e.quantity,
      })),
      actor_spatial_locations: rows(db.actorSpatialLocation).map((l) => ({
        entity_key: String(l.entityId),
        place_node_id: l.placeNodeId,
      })),
      place_graphs: rows(db.placeGraphDefinition).map((g) => ({
        place_graph_id: g.placeGraphId,
        display_name: g.displayName,
      })),
      place_nodes: rows(db.placeNode).map((n) => ({
        node_id: n.nodeId,
        place_graph_id: n.placeGraphId,
        display_name: n.displayName,
        pos_x: n.posX,
        pos_y: n.posY,
        pos_present: n.posPresent,
        description: n.description,
      })),
      place_edges: rows(db.placeEdge).map((e) => ({
        from_node_id: e.fromNodeId,
        to_node_id: e.toNodeId,
        edge_key: e.edgeKey,
      })),
      object_state: rows(db.objectState).map((s) => ({
        state_id: s.stateId,
        target_id: s.targetId,
        target_kind: s.targetKind,
        ...(s.targetKind.toLowerCase() === 'entity' ? { entity_key: s.targetId } : {}),
        value: s.value,
      })),
      world_time: rows(db.worldTime).map((t) => ({ tick: t.tick })),
    },
    name,
  );
}

export function watch(
  target: { url: string; db: string },
  receive: (snapshot: World | null) => void,
  open = connect,
) {
  let session: SpellkaveSession | undefined;
  let closed = false;
  let queued = false;
  let ready = false;
  function stop() {
    if (closed) return;
    closed = true;
    clearTimeout(deadline);
    session?.disconnect();
  }
  function failed() {
    if (closed) return;
    stop();
    receive(null);
  }
  const deadline = setTimeout(failed, 15_000);
  function update() {
    if (!session || closed || queued || !ready) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      if (!session || closed) return;
      try {
        receive(projectSession(session, target.db));
      } catch {
        failed();
      }
    });
  }
  void open(
    {
      ...target,
      token: null,
      connectedActorId: '0',
      readerManifests: [
        {
          requiredTables: [
            'place_node',
            'place_graph_definition',
            'place_edge',
            'actor',
            'entity',
            'actor_spatial_location',
            'object_state',
          ],
        },
      ],
    },
    { onError: failed, onDisconnect: failed, onUpdate: update },
  )
    .then(async (s) => {
      if (closed) {
        s.disconnect();
        return;
      }
      session = s;
      await s.ready;
      clearTimeout(deadline);
      ready = true;
      update();
    })
    .catch(failed);
  return stop;
}
