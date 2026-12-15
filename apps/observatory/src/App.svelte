<script lang="ts">
  import { Button } from '@spellkave/ui/button';
  import Pool from './Pool.svelte';
  import { freshness, moments, stories, watchSnapshots, type LocalState } from './observations';

  let { localEnabled = __OBSERVATORY_LOCAL__ }: { localEnabled?: boolean } = $props();
  let selected = $state(moments.length - 1);
  let mode = $state<'recorded' | 'local'>('recorded');
  let local = $state<LocalState>({ snapshot: null, availability: 'loading' });
  let now = $state(Date.now());
  const moment = $derived(moments[selected]!);
  const story = $derived(stories[moment.event]!);
  const localSnapshot = $derived(mode === 'local' ? local.snapshot : null);
  const readout = $derived(localSnapshot ?? moment);
  const status = $derived(mode === 'recorded' ? 'Recorded' : local.availability === 'loading' ? 'Connecting' :
    local.availability === 'unavailable' ? (localSnapshot ? 'Last known' : 'Unavailable') :
    localSnapshot && freshness(localSnapshot, now) === 'stale' ? 'Stale' : 'Fresh');
  const captureAge = $derived(localSnapshot ? Math.max(0, Math.floor((now - Date.parse(localSnapshot.observedAt)) / 1000)) : 0);
  const ageText = $derived(captureAge < 60 ? `${captureAge}s ago` : `${Math.floor(captureAge / 60)}m ${captureAge % 60}s ago`);

  $effect(() => {
    if (mode !== 'local' || !localEnabled) return;
    const stop = watchSnapshots(state => { local = state; now = Date.now(); });
    const clock = setInterval(() => { now = Date.now(); }, 1_000);
    return () => { stop(); clearInterval(clock); };
  });

  function choose(index: number) { selected = index; mode = 'recorded'; }
</script>

<svelte:head><title>First Life · Spellkave Observatory</title></svelte:head>

<a class="skip-link" href="#observatory">Skip to observations</a>
<div class="page-shell">
  <header class="masthead">
    <a class="wordmark" href="#page-title">SPELLKAVE<span> / OBSERVATORY</span></a>
    <span class="edition sk-label">Field journal <span aria-hidden="true">↗</span> First Life</span>
  </header>
  <main id="observatory">
    <section class="introduction" aria-labelledby="page-title">
      <div>
        <p class="eyebrow sk-label">Evolution study <span aria-hidden="true">/</span> Chapter 001</p>
        <h1 id="page-title" class="sk-display">Life starts<br/>with <em>one cell.</em></h1>
      </div>
      <div class="intro-note"><span class="note-index sk-num">01—05</span><p>A pool. A cell. A single reserve of energy.<br/>Follow the first small changes that became a lasting history.</p><span class="sk-label">Five recorded observations · 15 Dec 2026</span></div>
    </section>

    <section class="view-controls" aria-label="Observation source">
      <div class="source-buttons">
        <Button variant={mode === 'recorded' ? 'woven-primary' : 'woven-secondary'} aria-pressed={mode === 'recorded'} onclick={() => { mode = 'recorded'; }}>Recorded replay</Button>
        {#if localEnabled}
          <Button variant={mode === 'local' ? 'woven-primary' : 'woven-secondary'} aria-pressed={mode === 'local'} onclick={() => { mode = 'local'; }}>View local snapshots</Button>
        {/if}
      </div>
      <p>{mode === 'local' ? 'Read-only local preview · checked every 15 seconds' : 'Reviewed moments · explore at your own pace'}</p>
    </section>

    <div class="observation-grid">
      <Pool actors={readout.actors} places={readout.places} energy={readout.energy}/>
      <section class="readout" aria-labelledby="readout-title">
        <div class="readout-heading"><h2 id="readout-title" class="sk-label">{localSnapshot ? 'Local readout' : 'Recorded readout'}</h2><span class="status" data-state={status}>{status}</span></div>
        <div class="source-detail" role="status" aria-live="polite" aria-atomic="true">
          {#if mode === 'recorded'}
            <p>Observation {String(selected + 1).padStart(2, '0')} of 05</p><time datetime={moment.date}>{moment.date} · date recorded</time>
          {:else if local.availability === 'loading'}
            <p>Waiting for the local bridge.</p><span>Showing recorded observation {selected + 1} until a valid capture arrives.</span>
          {:else if localSnapshot}
            <p>{status === 'Last known' ? 'Local source unavailable. Keeping the last valid capture.' : status === 'Stale' ? 'This capture is older than 90 seconds.' : 'A recent capture from the local source.'}</p>
            <time datetime={localSnapshot.observedAt}>Captured {localSnapshot.observedAt}</time>
          {:else}
            <p>Local source unavailable or invalid.</p><span>Showing recorded observation {selected + 1}. The next check is automatic.</span>
          {/if}
        </div>
        {#if localSnapshot}<p class="capture-age">Capture age: {ageText}{freshness(localSnapshot, now) === 'stale' ? ' · stale' : ''}</p>{/if}
        <dl class="metrics" aria-label="Observed counts and energy">
          <div><dt>Actors</dt><dd class="sk-num">{readout.actors}</dd></div>
          <div><dt>Places</dt><dd class="sk-num">{readout.places}</dd></div>
          <div class="energy"><dt>Energy reserve</dt><dd class="sk-num">{readout.energy === null ? '—' : readout.energy}<span> / 1</span></dd></div>
        </dl>
        <div class="reserve-track" aria-hidden="true"><span class:filled={readout.energy === 1}></span></div>
        <p class="reserve-label">{readout.energy === null ? 'No cell recorded' : readout.energy === 1 ? 'Full reserve' : 'Empty reserve'}</p>
        <div class="readout-note"><span class="sk-label">{localSnapshot ? 'About this view' : 'At this moment'}</span><h3 class="sk-title">{localSnapshot ? 'A capture, held in time.' : story.title}</h3><p>{localSnapshot ? 'Counts and energy describe the capture above. This field of view follows one illustrative cell; it is not a map or a stream of world activity.' : story.text}</p></div>
      </section>
    </div>

    <section class="journal" aria-labelledby="journal-title">
      <div class="section-heading"><h2 id="journal-title" class="sk-title">The record of a beginning</h2><p>Select a moment to return to recorded replay.</p></div>
      <ol class="timeline">
        {#each moments as item, i}
          <li class:chosen={mode === 'recorded' && selected === i}>
            <button type="button" aria-pressed={mode === 'recorded' && selected === i} onclick={() => choose(i)}>
              <span class="step-number sk-num">{String(i + 1).padStart(2, '0')}</span>
              <span class="step-copy"><strong>{stories[item.event]!.label}</strong><span>{item.actors} {item.actors === 1 ? 'actor' : 'actors'} · {item.energy === null ? 'no reserve' : `energy ${item.energy}/1`}</span></span>
              <span class="step-mark" aria-hidden="true">{mode === 'recorded' && selected === i ? '↗' : '→'}</span>
            </button>
          </li>
        {/each}
      </ol>
    </section>

    <aside class="reading-band" aria-labelledby="reading-title">
      <span class="reading-number sk-num" aria-hidden="true">i.</span>
      <div><h2 id="reading-title" class="sk-title">Small changes. An honest record.</h2><p>These five observations came from hosted play. The owner counted places and actors; the player checked the cell’s energy. Counts between inventories carry forward the last known inventory. The illustration explains the record; surrounding marks are water texture, not creatures.</p></div>
      <div class="reading-detail"><span class="sk-label">How to read this journal</span><p>{localEnabled ? 'Local snapshots are optional. Fresh means a capture is at most 90 seconds old. A failed check keeps the last valid readout, clearly labelled.' : 'Replay works offline after the app loads. This view makes no observation requests. Local preview is available only through an explicit development opt-in.'}</p></div>
    </aside>
  </main>
  <footer><span class="wordmark">SPELLKAVE</span><p>First Life / An evolution field journal</p><span class="sk-label">One cell. A persistent world.</span></footer>
</div>
