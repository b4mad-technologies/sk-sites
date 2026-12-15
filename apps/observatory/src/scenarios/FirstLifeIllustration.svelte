<script lang="ts">
  import Pool from './FirstLifePoolArt.svelte';
  import type { Frame } from '../scenario';
  let { frame }: { frame: Frame } = $props();
  const values = $derived(Object.fromEntries(frame.values.map(value => [value.id, value.value])));
</script>
<Pool actors={Number(values.actors)} places={Number(values.places)} energy={typeof values.energy === 'number' ? values.energy : null}/>
