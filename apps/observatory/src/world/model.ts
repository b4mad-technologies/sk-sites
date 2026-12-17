import { parse } from 'smol-toml';

export type Row = Record<string, unknown>;
export type Entry = { kind: string; label: string; key: string; row: Row };
export type Point = { x: number; y: number };
export const limit = 2_000_000;
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const isRow = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);
export const format = (v: unknown) =>
  JSON.stringify(v, (_, item) => (typeof item === 'bigint' ? String(item) : item), 2);
export function readWorld(input: string) {
  if (input.length > limit) throw new Error('File exceeds the size limit');
  const doc = parse(input, { integersAsBigInt: 'asNeeded' }) as Row;
  if (!Array.isArray(doc.bundles) || !isRow(doc.bundles[0])) throw new Error('No bundle');
  return indexWorld(doc, text(doc.bundles[0].display_name) || text(doc.bundles[0].bundle_id) || 'World');
}

export function indexWorld(doc: Row, name: string, connected = false) {
  const entries: Entry[] = [];
  const header: Row = Object.create(null);
  for (const [kind, value] of Object.entries(doc)) {
    if (!Array.isArray(value) || !value.every(isRow)) {
      header[kind] = value;
      continue;
    }
    for (const [i, row] of value.entries()) {
      const field = Object.keys(row).find((k) => k !== 'bundle_id' && k.endsWith('_id'));
      const label =
        text(row.display_name) ||
        text(row.name) ||
        text(row.entity_key) ||
        text(row.actor_entity_key) ||
        text(row[field ?? '']) ||
        text(row.bundle_id) ||
        String(i + 1);
      const primary: Record<string, unknown> = {
        actors: row.actor_id,
        ground_items: row.entity_id,
        entities: row.entity_id,
        actor_spatial_locations: row.entity_id,
        place_graphs: row.place_graph_id,
        place_nodes: row.node_id,
        place_edges: row.edge_id,
        object_state: row.key,
        world_time: row.id,
      };
      const id = connected ? primary[kind] ?? row.id ?? row.key : i;
      entries.push({ kind, label, key: kind + '/' + String(id ?? i), row });
    }
  }
  if (Object.keys(header).length)
    entries.push({ kind: 'document', label: 'Manifest header', key: 'document', row: header });
  const of = (kind: string) => entries.filter((e) => e.kind === kind);
  const actors = of('actors'),
    places = of('place_nodes'),
    edges = of('place_edges');
  const locations = new Map(
    of('actor_spatial_locations').map((e) => [text(e.row.entity_key), text(e.row.place_node_id)]),
  );
  const placeFor = (actor: Entry) => locations.get(text(actor.row.entity_key));

  return {
    name,
    entries,
    actors,
    places,
    edges,
    placeFor,
    partial:
      !!doc.include ||
      of('bundles').some((e) => Array.isArray(e.row.depends_on) && e.row.depends_on.length > 0),
  };
}
export type World = ReturnType<typeof readWorld>;

// Project one coordinate system at a time. Never invent positions for missing rows.
export function project(places: Entry[]) {
  const positioned = places.flatMap((e) => {
    const { pos_x: x, pos_y: y, pos_present } = e.row;
    if (
      pos_present === false ||
      typeof x !== 'number' ||
      typeof y !== 'number' ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    )
      return [];
    return [{ e, x, y }];
  });
  const result = new Map<string, Point>();
  if (!positioned.length) return result;
  const xs = positioned.map((p) => p.x),
    ys = positioned.map((p) => p.y);
  const left = Math.min(...xs),
    bottom = Math.min(...ys);
  const width = Math.max(...xs) - left,
    height = Math.max(...ys) - bottom;
  const scale = Math.min(width ? 64 / width : Infinity, height ? 56 / height : Infinity);
  for (const { e, x, y } of positioned)
    result.set(text(e.row.node_id), {
      x: 50 + (x - left - width / 2) * (Number.isFinite(scale) ? scale : 1),
      y: 50 - (y - bottom - height / 2) * (Number.isFinite(scale) ? scale : 1),
    });
  return result;
}
