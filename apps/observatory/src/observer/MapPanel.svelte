<script lang="ts">
  import { MapCanvas, type MapNotice } from '@spellkave/map-canvas';
  import type { WorldFrame } from '../world/connection';
  import { visiblePins, type ObserverPin } from './map-source';

  let { origin, slug, frame, onSelect }: {
    origin: string; slug: string; frame: WorldFrame; onSelect: (key: string) => void;
  } = $props();

  // Clock-only updates must not restart pending map lookups.
  const signature = $derived(JSON.stringify(visiblePins(frame)));
  const pins: ObserverPin[] = $derived(JSON.parse(signature));
  let drawn = $state.raw<{ pins: ObserverPin[]; nodes: ReadonlySet<string> }>();
  let notice = $state.raw<MapNotice>();
  const mapped = $derived(drawn?.pins === pins ? pins.filter(p => drawn?.nodes.has(p.placeNodeId)).length : undefined);

  function pickPlace(nodeId: string | null) {
    const place = frame.places.find(p => p.nodeId === nodeId);
    if (place) onSelect(place.key);
  }
</script>

<p class="observer-caption" role="status">
  {#if notice?.kind === 'failed' || notice?.kind === 'blocked'}
    {notice.text}
  {:else if !pins.length}
    No visible actor or ground item positions match the received places.
  {:else if mapped === undefined}
    Locating {pins.length} visible positions…
  {:else}
    {mapped} of {pins.length} visible actors and ground stacks have mapped positions.
  {/if}
  Records without a mapped position remain in Records.
</p>
<div class="observer-map-mount">
  <MapCanvas gatewayOrigin={origin} {slug} publicMap token="" mode="full" satellite={false}
    occupancyPlaces={pins} onNotice={value => notice = value}
    onDrawableNodes={nodes => drawn = {pins, nodes}}
    onPlaceClick={place => pickPlace(place.nodeId)}
    onActorClick={actor => {
      const pin = pins.find(p => p.entityId === actor.entityId && p.placeNodeId === actor.placeNodeId);
      if (pin) onSelect(pin.key);
    }}/>
</div>

<style>
  .observer-map-mount { position:relative; height:480px; min-width:0; }
  @media(max-width:600px) { .observer-map-mount { height:380px; } }
</style>
