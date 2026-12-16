<script lang="ts">
  import { tick } from 'svelte';
  import Viewer from './Viewer.svelte';
  import { scenarios } from './scenarios';
  let { localEnabled = __OBSERVATORY_LOCAL__, publicLiveEnabled = __OBSERVATORY_PUBLIC_LIVE__ }: { localEnabled?: boolean; publicLiveEnabled?: boolean } = $props();
  let scenarioId = $state(scenarios[0]!.id);
  const scenario = $derived(scenarios.find(item => item.id === scenarioId)!);
  async function switchScenario(event: Event & {currentTarget: HTMLSelectElement}) {
    scenarioId = event.currentTarget.value;
    await tick();
    document.getElementById('scenario-picker')?.focus();
  }
</script>
{#snippet configuration()}
  <label class="scenario-picker"><span class="sk-label">Scenario</span><select id="scenario-picker" value={scenarioId} onchange={switchScenario}>{#each scenarios as item}<option value={item.id}>{item.name}</option>{/each}</select></label>
{/snippet}
{#key scenario.id}<Viewer {scenario} {localEnabled} {publicLiveEnabled} {configuration}/>{/key}
