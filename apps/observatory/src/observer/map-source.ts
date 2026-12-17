import type { OccupancyPlace } from '@spellkave/map-canvas';
import type { WorldFrame } from '../world/connection';

export interface ObserverPin extends OccupancyPlace {
  key: string;
}

export function visiblePins(frame: WorldFrame): ObserverPin[] {
  const labels = new Map(frame.world.actors.map(actor => [actor.key, actor.label]));
  const places = new Map(frame.places.map(place => [place.key, place.nodeId]));
  const actors = frame.actors.flatMap(({key, entityId, placeKey, placeNodeId}) => {
    if (!entityId || !placeKey || !placeNodeId || places.get(placeKey) !== placeNodeId) return [];
    return [{key, entityId, placeNodeId, name: labels.get(key) || entityId}];
  });
  const nodeIds = new Set(frame.places.map(place => place.nodeId));
  const items = frame.world.entries.flatMap(entry => {
    if (entry.kind !== 'ground_items') return [];
    const { entity_id, place_node_id, name, quantity } = entry.row;
    if (typeof entity_id !== 'string' || typeof place_node_id !== 'string' || !nodeIds.has(place_node_id)) return [];
    return [{key: entry.key, entityId: entity_id, placeNodeId: place_node_id,
      name: `${typeof name === 'string' ? name : entity_id} × ${String(quantity)}`}];
  });
  return [...actors, ...items];
}
