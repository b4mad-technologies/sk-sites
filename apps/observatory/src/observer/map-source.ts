import type { OccupancyPlace } from '@spellkave/map-canvas';
import type { WorldFrame } from '../world/connection';

export interface ObserverPin extends OccupancyPlace {
  key: string;
}

export function visiblePins(frame: WorldFrame): ObserverPin[] {
  const labels = new Map(frame.world.actors.map(actor => [actor.key, actor.label]));
  const places = new Map(frame.places.map(place => [place.key, place.nodeId]));
  return frame.actors.flatMap(({key, entityId, placeKey, placeNodeId}) => {
    if (!entityId || !placeKey || !placeNodeId || places.get(placeKey) !== placeNodeId) return [];
    return [{key, entityId, placeNodeId, name: labels.get(key) || entityId}];
  });
}
