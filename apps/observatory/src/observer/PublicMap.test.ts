import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { projectPublicFrame } from '@spellkave/world-client';
import PublicMap from './PublicMap.svelte';

afterEach(cleanup);
test('public map and its list expose ground stack quantities and select the original record', async () => {
  const frame = projectPublicFrame({version:1,reader:'workshop',rows:{
    actors:[],entities:[],actor_spatial_locations:[],object_state:[],place_edges:[],world_time:[],
    place_graphs:[{place_graph_id:'workshop',display_name:'Workshop'}],
    place_nodes:[{node_id:'dock',place_graph_id:'workshop',display_name:'Dock',pos_present:true,pos_x:0,pos_y:0}],
    ground_items:[{entity_id:'9007199254740993',name:'Copper coil',entity_def_id:'workshop/coil',place_node_id:'dock',quantity:'18446744073709551615'}],
  }},'Workshop');
  const onSelect = vi.fn();
  render(PublicMap,{frame,onSelect});
  const item = screen.getByRole('button',{name:'Copper coil × 18446744073709551615'});
  await fireEvent.click(item);
  expect(onSelect).toHaveBeenLastCalledWith(frame.world.entries.find(e=>e.kind==='ground_items')!.key);
  expect(screen.getByTitle('Dock').textContent).toContain('Copper coil');
});
