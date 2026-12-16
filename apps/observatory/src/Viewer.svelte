<script lang="ts">
  import { Button } from '@spellkave/ui/button';
  import { untrack, type Snippet } from 'svelte';
  import { freshness, type Scenario } from './scenario';
  import { watchSnapshots, type LocalState } from './transport';

  let { scenario, localEnabled = false, publicLiveEnabled = false, configuration }: { scenario: Scenario; localEnabled?: boolean; publicLiveEnabled?: boolean; configuration?: Snippet } = $props();
  // App keys each mount by adapter identity, resetting source and pending work.
  let selected = $state(untrack(() => (scenario.recordings?.length ?? 0) - 1));
  let mode = $state<'offline' | 'local'>('offline');
  let local = $state<LocalState>({ snapshot: null, availability: 'loading' });
  let now = $state(Date.now());
  const recordings = $derived(scenario.recordings ?? []);
  const recording = $derived(recordings[selected]);
  const offlineFrame = $derived(recording ?? scenario.offlineFrame);
  const localSnapshot = $derived(mode === 'local' ? local.snapshot : null);
  const frame = $derived(localSnapshot ?? offlineFrame);
  const status = $derived(mode === 'offline' ? (recording ? 'Recorded' : offlineFrame ? 'Offline' : 'Unavailable') : local.availability === 'loading' ? 'Connecting' :
    local.availability === 'unavailable' ? (localSnapshot ? 'Last known' : 'Unavailable') :
    localSnapshot && freshness(localSnapshot, now) === 'stale' ? 'Stale' : 'Fresh');
  const captureAge = $derived(localSnapshot ? Math.max(0, Math.floor((now - Date.parse(localSnapshot.observedAt)) / 1000)) : 0);
  const ageText = $derived(captureAge < 60 ? `${captureAge}s ago` : `${Math.floor(captureAge / 60)}m ${captureAge % 60}s ago`);
  const Illustration = $derived(scenario.Illustration);
  const Detail = $derived(scenario.Detail);
  const fallbackText = $derived(offlineFrame ? `Showing ${recording ? 'recorded observation ' + (selected + 1) : offlineFrame.label}.` : 'No offline observations are available.');

  $effect(() => {
    if (mode !== 'local' || !(localEnabled || publicLiveEnabled)) return;
    const stop = watchSnapshots(scenario.parseCapture, state => { local = state; now = Date.now(); });
    const clock = setInterval(() => { now = Date.now(); }, 1_000);
    return () => { stop(); clearInterval(clock); };
  });
  function choose(index: number) { selected = index; mode = 'offline'; }
</script>

<svelte:head><title>{scenario.name} · Spellkave Observatory</title></svelte:head>
<a class="skip-link" href="#observatory">Skip to observations</a>
<div class="page-shell">
  <header class="masthead">
    <a class="wordmark" href="#page-title">SPELLKAVE<span> / OBSERVATORY</span></a>
    {@render configuration?.()}
  </header>
  <main id="observatory">
    <section class="introduction" aria-labelledby="page-title">
      <div><p class="eyebrow sk-label">{scenario.kicker}</p><h1 id="page-title" class="sk-display">{scenario.title}</h1></div>
      <div class="intro-note"><span class="note-index sk-num">OBS / {scenario.id}</span><p>{scenario.description}</p><span class="sk-label">{recordings.length ? `${recordings.length} recorded observations` : scenario.offlineLabel}</span></div>
    </section>
    <section class="view-controls" aria-label="Observation source">
      <div class="source-buttons">
        <Button variant={mode === 'offline' ? 'woven-primary' : 'woven-secondary'} aria-pressed={mode === 'offline'} onclick={() => { mode = 'offline'; }}>{scenario.offlineLabel}</Button>
        {#if localEnabled || publicLiveEnabled}<Button variant={mode === 'local' ? 'woven-primary' : 'woven-secondary'} aria-pressed={mode === 'local'} onclick={() => { mode = 'local'; }}>{publicLiveEnabled ? 'View live snapshots' : 'View local snapshots'}</Button>{/if}
      </div>
      <p>{mode === 'local' ? `${publicLiveEnabled ? 'Read-only live snapshots' : 'Read-only local preview'} · checked every 15 seconds` : 'Offline view · explore at your own pace'}</p>
    </section>
    <div class="observation-grid" class:solo={!Illustration || !frame}>
      {#if Illustration && frame}<Illustration {frame}/>{/if}
      <section class="readout" aria-labelledby="readout-title">
        <div class="readout-heading"><h2 id="readout-title" class="sk-label">{localSnapshot ? (publicLiveEnabled ? 'Live readout' : 'Local readout') : recording ? 'Recorded readout' : frame ? 'Offline readout' : 'No readout'}</h2><span class="status" data-state={status}>{status}</span></div>
        <div class="source-detail" role="status" aria-live="polite" aria-atomic="true">
          {#if mode === 'offline'}
            <p>{recording ? `Observation ${String(selected + 1).padStart(2, '0')} of ${String(recordings.length).padStart(2, '0')}` : frame?.label ?? 'No offline observations are available.'}</p>
            {#if frame?.recordedDate}<time datetime={frame.recordedDate}>{frame.recordedDate} · date recorded</time>{/if}
          {:else if local.availability === 'loading'}
            <p>Waiting for the {publicLiveEnabled ? 'live source' : 'local bridge'}.</p><span>{fallbackText}</span>
          {:else if localSnapshot}
            <p>{status === 'Last known' ? 'Snapshot source unavailable. Keeping the last valid capture.' : status === 'Stale' ? 'This capture is older than 90 seconds.' : 'A recent capture from the snapshot source.'}</p>
            <time datetime={localSnapshot.observedAt}>Captured {localSnapshot.observedAt}</time>
          {:else}
            <p>Snapshot source unavailable or invalid.</p><span>{fallbackText} The next check is automatic.</span>
          {/if}
        </div>
        {#if localSnapshot}<p class="capture-age">Capture age: {ageText}{freshness(localSnapshot, now) === 'stale' ? ' · stale' : ''}</p>{/if}
        {#if frame}
          <dl class="metrics" aria-label="Observed values">
            {#each frame.values as value (value.id)}
              <div class:wide={value.wide}><dt>{value.label}</dt><dd class="sk-num">{value.value}{#if value.unit}<span> {value.unit}</span>{/if}</dd></div>
            {/each}
          </dl>
          {#if Detail}<Detail {frame}/>{/if}
          {#if frame.note}<div class="readout-note"><span class="sk-label">{localSnapshot ? 'About this view' : 'At this moment'}</span><h3 class="sk-title">{frame.note.title}</h3><p>{frame.note.text}</p></div>{/if}
        {:else}<p class="empty-readout">No values to display. Select a source with observations or wait for a valid capture.</p>{/if}
      </section>
    </div>
    {#if recordings.length}
      <section class="journal" aria-labelledby="journal-title">
        <div class="section-heading"><h2 id="journal-title" class="sk-title">{scenario.recordTitle}</h2><p>Select a moment to return to recorded replay.</p></div>
        <ol class="timeline">
          {#each recordings as item, i (item.id)}
            <li class:chosen={mode === 'offline' && selected === i}><button type="button" aria-pressed={mode === 'offline' && selected === i} onclick={() => choose(i)}><span class="step-number sk-num">{String(i + 1).padStart(2, '0')}</span><span class="step-copy"><strong>{item.label}</strong><span>{item.summary}</span></span><span class="step-mark" aria-hidden="true">{mode === 'offline' && selected === i ? '↗' : '→'}</span></button></li>
          {/each}
        </ol>
      </section>
    {/if}
    <aside class="reading-band" aria-labelledby="reading-title">
      <span class="reading-number sk-num" aria-hidden="true">i.</span>
      <div><h2 id="reading-title" class="sk-title">About this observation source</h2><p>{scenario.guide}</p></div>
      <div class="reading-detail"><span class="sk-label">An honest record</span><p>{localEnabled || publicLiveEnabled ? 'Snapshots are optional. Fresh means a capture is at most 90 seconds old. A failed check keeps the last valid readout, clearly labelled.' : 'The offline view makes no snapshot requests. Snapshot viewing requires explicit configuration and selection.'}</p></div>
    </aside>
  </main>
  <footer><span class="wordmark">SPELLKAVE</span><p>{scenario.name} / Observatory</p><span class="sk-label">Read-only observations</span></footer>
</div>
