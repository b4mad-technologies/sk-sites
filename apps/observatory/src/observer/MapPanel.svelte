<script lang="ts">
  import { MapCanvas } from '@spellkave/map-canvas';
  let { origin, slug, onPlace }: { origin: string; slug: string; onPlace: (nodeId: string | null) => void } = $props();
</script>

<div class="observer-map-mount">
  <MapCanvas gatewayOrigin={origin} {slug} token="" mode="medium" satellite={false}
    onPlaceClick={place => onPlace(place.nodeId)}/>
</div>

<style>
  .observer-map-mount { position:relative; height:480px; min-width:0; }
  @media(max-width:600px) { .observer-map-mount { height:380px; } }
</style>
