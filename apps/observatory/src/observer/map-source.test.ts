import { expect, test } from 'vitest';
import type { WorldFrame, SourceCoverage } from '../world/connection';
import { indexWorld } from '../world/model';
import { visiblePins } from './map-source';

test('only actors with a visible body reference and matching place can be pinned', () => {
  const world = indexWorld({ actors: [{ actor_id: 7, name: 'Guide' }] }, 'Canal', true);
  const known = { key: 'actors/7', actorId: '7', entityId: '9', placeKey: 'place_nodes/dock', placeNodeId: 'dock' };
  const frame: WorldFrame = {
    world, clock: [], coverage: {} as SourceCoverage,
    places: [{ key: 'place_nodes/dock', nodeId: 'dock', graphId: 'bay' }],
    actors: [known, { ...known, entityId: null }, { ...known, placeKey: null },
      { ...known, placeNodeId: 'different' }, { ...known, placeNodeId: null }],
  };
  expect(visiblePins(frame)).toEqual([{ key: known.key, name: 'Guide', entityId: '9', placeNodeId: 'dock' }]);
  expect(visiblePins({ ...frame, places: [] })).toEqual([]);
  expect(visiblePins({ ...frame, actors: [] })).toEqual([]);
});


test('ground stacks use only received places and preserve exact quantities in map lists', () => {
  const world = indexWorld({ ground_items: [
    {entity_id:'9007199254740993',name:'Copper coil',entity_def_id:'workshop/coil',place_node_id:'dock',quantity:'18446744073709551615'},
    {entity_id:'2',name:'Unmapped',entity_def_id:'workshop/coil',place_node_id:'missing',quantity:'1'},
  ] }, 'Workshop', true);
  const frame: WorldFrame = {world,clock:[],coverage:{} as SourceCoverage,actors:[],
    places:[{key:'place_nodes/dock',nodeId:'dock',graphId:'workshop'}]};
  expect(visiblePins(frame)).toEqual([{key:'ground_items/9007199254740993',entityId:'9007199254740993',placeNodeId:'dock',name:'Copper coil × 18446744073709551615'}]);
  expect(visiblePins({...frame,places:[]})).toEqual([]);
  expect(visiblePins({...frame,world:indexWorld({},'Empty',true)})).toEqual([]);
});
