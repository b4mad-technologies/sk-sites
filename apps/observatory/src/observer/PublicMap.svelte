<script lang="ts">
  import type { PublicProjection } from '../world/connection';
  import { visiblePins } from './map-source';

  let { frame, onSelect }: { frame: PublicProjection; onSelect: (key: string) => void } = $props();
  function project(nodes: PublicProjection['places']) {
    const points = new Map<string, { x: number; y: number }>();
    let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
    for (const { nodeId, position } of nodes) {
      if (!position) continue;
      points.set(nodeId, position);
      left = Math.min(left, position.x);
      right = Math.max(right, position.x);
      bottom = Math.min(bottom, position.y);
      top = Math.max(top, position.y);
    }
    const scale = Math.min(64 / (right - left), 56 / (top - bottom));
    for (const [id, point] of points) {
      points.set(id, {
        x: left === right ? 50 : 50 + (point.x - (left + right) / 2) * scale,
        y: bottom === top ? 50 : 50 + (point.y - (bottom + top) / 2) * scale,
      });
    }
    return points;
  }
  let selected = $state('');
  const graphs = $derived(frame.regions);
  const graph = $derived(graphs.find(g => g.key === selected) ?? graphs[0]);
  const places = $derived(frame.places.filter(p => p.graphId === graph?.graphId));
  const points = $derived(project(places));
  const pins = $derived(visiblePins(frame));
</script>

{#if graph}
  <label class="region">Region
    <select value={graph.key} onchange={event => selected = event.currentTarget.value}>
      {#each graphs as g}<option value={g.key}>{g.label}</option>{/each}
    </select>
  </label>
  {#if points.size}
    <div class="terrain">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {#each frame.links as edge}
          {@const a = points.get(edge.from)}
          {@const b = points.get(edge.to)}
          {#if a && b}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />{/if}
        {/each}
      </svg>
      {#each places as place, i}
        {@const point = points.get(place.nodeId)}
        {#if point}
          {@const occupants = pins.filter(pin => pin.placeNodeId === place.nodeId)}
          <button style:left={point.x + '%'} style:bottom={point.y + '%'} onclick={() => onSelect(place.key)}
            aria-label={place.label} title={place.label}>
            {i+1}
            {#if occupants.length}<span>{occupants[0]?.name}{occupants.length > 1 ? ' +' + (occupants.length - 1) : ''}</span>{/if}
          </button>
        {/if}
      {/each}
    </div>
  {:else}
    <p class="observer-caption">No coordinates supplied for this region.</p>
  {/if}
  {#each places as place, i}
    <div class="occupants">
      <button onclick={() => onSelect(place.key)}>{i+1}. {place.label}</button>
      {#each pins.filter(pin => pin.placeNodeId === place.nodeId) as pin}
        <button onclick={() => onSelect(pin.key)}>{pin.name}</button>
      {/each}
    </div>
  {/each}
{:else}
  <p class="observer-caption">This view supplied no regions.</p>
{/if}

<style>
  .region { display:flex; gap:10px; align-items:center; padding:12px 16px; font-size:12px; }
  .terrain { position:relative; margin:1rem 0; aspect-ratio:1.55; background:radial-gradient(var(--observer-line) 1px, transparent 1px) 0 0/16px 16px; }
  svg { position:absolute; width:100%; height:100%; transform:scaleY(-1); }
  line { stroke:var(--primary); stroke-width:1.5; vector-effect:non-scaling-stroke; }
  .terrain button { position:absolute; transform:translate(-50%,50%); border:2px solid var(--primary); border-radius:50%; min-width:36px; height:36px; padding:0; background:var(--background); }
  .terrain button span { position:absolute; top:110%; left:50%; transform:translateX(-50%); max-width:9ch; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; color:var(--primary); }
  .occupants { display:flex; flex-wrap:wrap; gap:.5rem; padding:.5rem 0; }
  .occupants button { padding:5px 10px; }
</style>
