<script lang="ts">
  import type { Frame } from '../scenario';
  let { frame }: { frame: Frame } = $props();
  const energy = $derived(frame.values.find(value => value.id === 'energy')?.value);
</script>
<div class="reserve-track" aria-hidden="true"><span class:filled={energy === 1}></span></div>
<p class="reserve-label">{energy === '—' ? 'No cell recorded' : energy === 1 ? 'Full reserve' : 'Empty reserve'}</p>
<style>
  .reserve-track { margin-top: 12px; height: 7px; background: var(--secondary); border: 1px solid var(--input); }
  .reserve-track span { display: block; height: 100%; }
  .reserve-track .filled { background: var(--primary); }
  .reserve-label { font-size: .7rem; margin: 8px 0 24px; color: var(--muted-foreground); text-align: right; }
</style>
