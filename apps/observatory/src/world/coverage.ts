// The reader subscribes to world_time by default.
export const sources = {
  world_time: 'world_time',
  actors: 'actor',
  entities: 'entity',
  actor_spatial_locations: 'actor_spatial_location',
  place_graphs: 'place_graph_definition',
  place_nodes: 'place_node',
  place_edges: 'place_edge',
  object_state: 'object_state',
} as const;

export function observerTarget(url?: string, db?: string, dev = false) {
  if (!url || !db || !/^(?:[a-z0-9][a-z0-9-]{0,62}|[a-f0-9]{64})$/.test(db)) return;
  if (dev && /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(url) && Number(url.split(':').pop()) <= 65535)
    return { url, db };
  try {
    const endpoint = new URL(url);
    if (endpoint.protocol === 'https:' && endpoint.origin === url && !endpoint.username && !endpoint.password)
      return { url, db };
  } catch {
    return;
  }
}
