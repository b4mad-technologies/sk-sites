import { type SpellkaveSession } from '@spellkave/world-client';
import { indexWorld, type World, type Row } from './model';

import { sources } from './coverage';

function fields(row: object): Row {
  return Object.fromEntries(
    Object.entries(row).map(([field, value]) => [
      field.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()),
      value,
    ]),
  );
}

export function projectSession(session: SpellkaveSession, name: string) {
  const db = session.conn.db;
  const rows = <T extends object>(table: { iter(): Iterable<T> }, extra?: (item: T) => Row) =>
    Array.from(table.iter(), (item) => ({ ...fields(item), ...extra?.(item) }));
  const data = {
    actors: rows(db.actor, (a) =>
      String(a.currentBody) === '0' ? {} : { entity_key: String(a.currentBody) },
    ),
    entities: rows(db.entity, (e) => ({ entity_key: String(e.entityId) })),
    actor_spatial_locations: rows(db.actorSpatialLocation, (l) => ({ entity_key: String(l.entityId) })),
    place_graphs: rows(db.placeGraphDefinition),
    place_nodes: rows(db.placeNode),
    place_edges: rows(db.placeEdge),
    object_state: rows(db.objectState, (s) =>
      s.targetKind.toLowerCase() === 'entity' ? { entity_key: s.targetId } : {},
    ),
    world_time: rows(db.worldTime),
  } satisfies Record<keyof typeof sources, Row[]>;
  return indexWorld(data, name, true);
}

