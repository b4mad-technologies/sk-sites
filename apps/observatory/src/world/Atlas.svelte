<script lang="ts">
  import { sources } from './coverage';
  import { tick } from 'svelte';
  import { format, project, type Entry, type World } from './model';
  let {world,connected=false}: {world: World;connected?:boolean} = $props();
  const kinds = $derived([...new Set(world.entries.map(e => e.kind))]);
  const graphs = $derived([...new Set(world.places.map(e=>String(e.row.place_graph_id ?? '')))]);
  let selectedGraph = $state('');
  const graph=$derived(graphs.includes(selectedGraph)?selectedGraph:graphs[0] ?? '');
  let selected = $state<string>();
  const current = $derived(world.entries.find(e=>e.key===selected) ?? world.actors[0] ?? world.places[0] ?? world.entries[0]);
  const places = $derived(world.places.filter(e=>String(e.row.place_graph_id ?? '')===graph));
  const points = $derived(project(places));
  const population = $derived.by(()=>{
    const byPlace = new Map<string,Entry[]>();
    for (const actor of world.actors) {
      const id = world.placeFor(actor);
      if (id) {
        if (!byPlace.has(id)) byPlace.set(id,[]);
        byPlace.get(id)!.push(actor);
      }
    }
    return byPlace;
  });
  const located = $derived(world.actors.filter(a=>points.has(world.placeFor(a) ?? '')).length);
  let zoom = $state(1);
  let viewport: HTMLDivElement;
  let filter = $state('');
  let query = $state('');
  let page = $state(0);
  const rows = $derived(world.entries.filter(e=>(!filter || e.kind===filter) &&
    (!query.trim() || [e.kind,e.label,format(e.row)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))));
  const pageSize = 20;
  const visiblePage=$derived(Math.max(0, Math.min(page, Math.ceil(rows.length/pageSize)-1)));
  const links = $derived.by(()=>{
    if (!current) return [];
    const key = current.row.entity_key ?? current.row.actor_entity_key;
    const node = current.kind==='actors' ? world.placeFor(current) : current.row.node_id;
    return world.entries.filter(e=>e!==current && (
      (key && (e.row.entity_key===key || e.row.actor_entity_key===key)) ||
      (node && (e.row.node_id===node || e.row.place_node_id===node || (e.kind==='actors' && world.placeFor(e)===node)))));
  });
  const title = (kind:string)=>kind.replaceAll('_',' ');
  let inspector: HTMLElement;
  async function select(e:Entry) {
    selected=e.key;
    const id = e.kind==='actors'?world.placeFor(e):e.row.node_id ?? e.row.place_node_id;
    const place = typeof id === 'string' && world.places.find(p=>p.row.node_id===id);
    if(place) selectedGraph=String(place.row.place_graph_id ?? '');
    await tick();
    inspector.scrollTop=0;
    inspector.focus({preventScroll:true});
    inspector.scrollIntoView?.({block:'nearest'});
  }
  async function resize(next:number) {
    zoom=next;
    await tick();
    viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2;
    viewport.scrollTop=(viewport.scrollHeight-viewport.clientHeight)/2;
  }
</script>

{#if connected}
  <details class="coverage" open>
    <summary>Tick {String(world.entries.find(e=>e.kind==='world_time')?.row.tick ?? 'unavailable')} · Connection coverage</summary>
    <p>These counts describe rows delivered to this visitor. Zero visible rows can also mean restricted visibility.</p>
    <ul>
      {#each Object.entries(sources) as [kind,id]}
        <li><code>{id}</code> <strong>{world.entries.filter(e=>e.kind===kind).length}</strong></li>
      {/each}
    </ul>
    <p>Other schema entries are outside this subscription. The viewer sends no game actions.</p>
  </details>
{/if}
<div class="field">
  <section class="chart" aria-label="World map">
    <div class="chartbar">
      {#if graphs.length>1}
        <select aria-label="Place graph" value={graph} onchange={event=>{
          selectedGraph=event.currentTarget.value;
          selected=places[0]?.key;
          void resize(1);
        }}>{#each graphs as g}<option value={g}>{g || 'Unnamed graph'}</option>{/each}</select>
      {:else}<span class="stamp">{world.entries.find(e=>e.kind==='place_graphs' && e.row.place_graph_id===graph)?.label || graph || 'Map'}</span>{/if}
      <div class="tools"><button aria-label="Zoom out" disabled={zoom<=1} onclick={()=>resize(zoom-.5)}>−</button>
        <button aria-label="Reset zoom" onclick={()=>resize(1)}>{zoom*100}%</button>
        <button aria-label="Zoom in" disabled={zoom>=4} onclick={()=>resize(zoom+.5)}>+</button></div>
    </div>
    <div class="viewport" bind:this={viewport}>
      <div class="surface" style:width={zoom*100+'%'} style:height={zoom*100+'%'}>
        <svg class="grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {#each world.edges as edge}
            {@const a=points.get(String(edge.row.from_node_id))}
            {@const b=points.get(String(edge.row.to_node_id))}
            {#if a && b}<line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#84aeaa" stroke-width="0.35"/>{/if}
          {/each}
        </svg>
        {#each places as place (place.key)}
          {@const id=String(place.row.node_id)}
          {@const p=points.get(id)}
          {@const occupants=population.get(id) ?? []}
          {#if p}
            <div class="pin" style:left={p.x+'%'} style:top={p.y+'%'}>
              {#if points.size===1}
                <svg class="contours" style:transform={'translate(-50%,-50%) scale('+zoom+')'} viewBox="-200 -200 400 400" aria-hidden="true">
                  {#each Array(24) as _,i}
                    {@const radius=47+i*5.7}
                    <polygon points={Array.from({length:160},(_,j)=>{
                      const t=j*Math.PI/80;
                      const r=radius*(1+.07*Math.sin(t*5+i*.12)+.04*Math.sin(t*3-i*.06)+.017*Math.cos(t*11));
                      return [Math.cos(t)*r,Math.sin(t)*r].join(',');
                    }).join(' ')} fill="none" stroke="#78c9c1" opacity={i%4===0?.34:.12}/>
                  {/each}
                  <circle r="176" stroke="#c5ad70" stroke-dasharray="1 9" opacity=".55" fill="none"/>
                  <path d="M0 -189v25M0 164v25M-189 0h25M164 0h25" stroke="#dfbd79" fill="none"/>
                </svg>
              {/if}
              <button class="place" class:chosen={current===place} onclick={()=>select(place)}>{place.label}</button>
              {#if occupants[0]}
                <button class="actor" class:chosen={!!current && occupants.includes(current)} onclick={()=>select(occupants.length>1 ? place : occupants[0]!)}
                  aria-label={occupants.length>1 ? 'Inspect '+occupants.length+' actors in '+place.label : 'Inspect '+occupants[0].label} title={occupants.map(a=>a.label).join(', ')}>
                  <span>{occupants.length===1?'✦':occupants.length}</span>
                </button>
              {/if}
            </div>
          {/if}
        {:else}<p class="missing">{connected?'No visible place nodes':'No place nodes in this file'}</p>{/each}
        {#if places.length && !points.size}<p class="missing">No map coordinates in this graph</p>{/if}
      </div>
    </div>
    <div class="legend"><span>◇ {points.size} of {places.length} places mapped</span><span>✦ {located} of {world.actors.length} actors on this map</span></div>
  </section>
  <section class="inspect" bind:this={inspector} tabindex="-1" aria-label="Selected record">
    {#if current}
      <div class="stamp">{title(current.kind)}</div>
      <h2>{current.label}</h2>
      <dl>{#each Object.entries(current.row) as [key,value]}
        <div><dt>{key}</dt><dd>{typeof value==='string' && value ? value : format(value)}</dd></div>
      {/each}</dl>
      {#if links.length}
        <h3>Related records</h3>
        {#each links as other (other.key)}
          <button class="row" onclick={()=>select(other)}>
            <span>{title(other.kind)}</span>
            <strong>{other.kind==='object_state' ? String(other.row.state_id) : other.label} ↗</strong>
          </button>
        {/each}
      {/if}
    {/if}
  </section>
</div>

<section class="records" aria-label={connected?"Visible records":"Manifest records"}>
  <div class="filters"><h2>Records</h2>
    <input type="search" aria-label="Search records" placeholder="Find an actor, place, field…" bind:value={query} oninput={()=>page=0}/>
    <select aria-label="Record type" bind:value={filter} onchange={()=>page=0}><option value="">All record types</option>
      {#each kinds as k}<option value={k}>{title(k)}</option>{/each}</select>
  </div>
  <p role="status">{rows.length} of {world.entries.length} {connected?'projected records':'manifest records'} · {kinds.length} types</p>
  {#each rows.slice(visiblePage*pageSize,(visiblePage+1)*pageSize) as item (item.key)}
    <button class="row" aria-pressed={current===item} onclick={()=>select(item)}>
      <span>{title(item.kind)}</span><strong>{item.label}</strong><span>↗</span>
    </button>
  {:else}<p>No matching records.</p>{/each}
  {#if rows.length>pageSize}
    <div class="tools"><button disabled={visiblePage===0} onclick={()=>page=visiblePage-1}>Previous</button>
    <span>{visiblePage+1} / {Math.ceil(rows.length/pageSize)}</span>
    <button disabled={(visiblePage+1)*pageSize>=rows.length} onclick={()=>page=visiblePage+1}>Next</button></div>
  {/if}
</section>

<style>
  .coverage { margin: 1rem 0; padding: 1rem; border: 1px solid #84aeaa66; border-radius: .75rem; }
  .coverage summary { cursor: pointer; font-weight: 600; }
  .coverage ul { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,16rem),1fr)); padding: 0; gap: .45rem 1.5rem; }
  .coverage li { display: flex; justify-content: space-between; gap: .5rem; }
  .coverage code { overflow-wrap: anywhere; }
</style>
