<script lang="ts">
  import { tick } from 'svelte';
  import { Markdown } from '@spellkave/ui/markdown';
  import type { ConnectionState } from '../world/connection';
  import { format } from '../world/model';
  import { searchSubjects, words, type Observation, type Subject } from './source';
  import { documentation, documentationVersions, type Documentation } from './documentation';
  import MapPanel from './MapPanel.svelte';
  import './observer.css';

  let { observation, source, sourceName, loading, error, connectionState, targetName, mapContext,
    onFile, onExample, onConnect, onDisconnect, onReconnect,
  }: {
    observation?: Observation; source: 'file' | 'live'; sourceName: string; loading: boolean; error: string;
    connectionState: ConnectionState; targetName?: string; mapContext?: { origin: string; slug: string };
    onFile: (file: File) => void; onExample: () => void; onConnect: () => void;
    onDisconnect: () => void; onReconnect: () => void;
  } = $props();
  let section = $state('overview');
  let query = $state('');
  let selection = $state<string>();
  let depth = $state('meaning');
  let view = $state('context');
  let page = $state(0);
  let input: HTMLInputElement;
  let inspector = $state<HTMLElement>();
  let helpHeading = $state<HTMLElement>();
  let helpTrigger = $state<HTMLButtonElement>();
  let help = $state(false);
  let docsQuery = $state('');
  let docs = $state.raw<Documentation>();
  let docsState = $state<'idle' | 'loading' | 'ready' | 'error'>('idle');
  let guideId = $state('');
  let apiId = $state('');
  let oldObservation: Observation | undefined;
  // Reset source-local selections on source replacement; preserve identity on live updates.
  $effect(() => {
    const next = observation;
    if (next !== oldObservation) {
      if (!next || next.origin === 'file' || oldObservation?.origin !== next.origin) {
        section = 'overview'; query = ''; selection = undefined; depth = 'meaning'; page = 0; help = false;
      }
      oldObservation = next;
    }
  });
  const subjects = $derived(observation?.subjects ?? []);
  const counts = $derived.by(() => {
    const totals = new Map<string, number>();
    for (const { collection } of subjects) totals.set(collection, (totals.get(collection) ?? 0) + 1);
    return totals;
  });
  const selected = $derived(selection ? subjects.find(s => s.key === selection) : subjects.find(s => s.collection === 'instances') ?? subjects[0]);
  const filtered = $derived(searchSubjects(subjects.filter(s => section === 'overview' || s.collection === section), query));
  const currentPage = $derived(Math.min(page, Math.max(0, Math.ceil(filtered.length / 20) - 1)));
  const visible = $derived(filtered.slice(currentPage * 20, (currentPage + 1) * 20));
  const relations = $derived((observation?.relations ?? []).filter(r => r.from === selected?.key || r.to === selected?.key));
  const neighbors = $derived(relations.flatMap(relation => {
    const other = subjects.find(s => s.key === (relation.from === selected?.key ? relation.to : relation.from));
    return other ? [{ subject: other, label: relation.label, outbound: relation.from === selected?.key }] : [];
  }));
  const guideHits = $derived(docs?.guides.queryAuthoringDocs(docsQuery, 8) ?? []);
  const guide = $derived(docs?.guides.getAuthoringDoc(guideId));
  const apiHits = $derived(docs?.entries.filter(entry => `${entry.id} ${entry.summary ?? ''}`.toLowerCase().includes(docsQuery.trim().toLowerCase())).slice(0, 20) ?? []);
  const api = $derived(docs?.entries.find(entry => `${entry.group}/${entry.id}` === apiId));

  function navigate(collection: string) { section = collection; query = ''; page = 0; }
  async function choose(subject: Subject, focus = false) {
    selection = subject.key; depth = 'meaning';
    if (focus) { await tick(); inspector?.focus({ preventScroll: true }); inspector?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' }); }
  }
  async function openDocumentation() {
    docsQuery = selected?.table ?? selected?.kind.replaceAll('_', ' ') ?? '';
    apiId = selected?.table ? `tables/${selected.table}` : '';
    guideId = ''; help = true;
    await tick(); helpHeading?.focus();
    if (!docs) await loadDocumentation();
  }
  async function loadDocumentation() {
    docsState = 'loading';
    try { docs = await documentation(); docsState = 'ready'; }
    catch { docsState = 'error'; }
  }
  async function closeHelp() { help = false; await tick(); helpTrigger?.focus(); }
  function selectRecord(key: string) {
    const record = subjects.find(s => s.key === key);
    if (record) void choose(record, true);
  }
</script>

<svelte:window onkeydown={event => { if (help && event.key === 'Escape') void closeHelp(); }}/>
<svelte:head><title>{observation?.name ?? 'World observer'} · Spellkave Observatory</title></svelte:head>
<div class="observer">
  <a class="observer-skip" href="#workspace">Skip to workspace</a>
  <header class="observer-header">
    <a class="observer-brand" href="/" aria-label="Observatory home"><span aria-hidden="true">✧</span><div>Spellkave<small>Observatory</small></div></a>
    <div class="observer-world"><span class="observer-label">World</span><strong>{observation?.name ?? targetName ?? 'No source'}</strong></div>
    <div class="observer-source"><span class="observer-dot"></span><div>{source === 'file' ? sourceName : connectionState.status}<small>{source === 'file' ? 'Authored file · no live connection' : 'Anonymous connection · received rows only'}</small></div></div>
    <input type="file" hidden bind:this={input} accept=".toml" aria-label="Manifest file" onchange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) onFile(file); }}/>
    <button class="observer-open" onclick={() => input.click()}>＋ Open manifest</button>
  </header>
  <div class="observer-study"><span class="observer-label">World observer</span><span>{observation?.origin === 'live' ? observation.clock.length ? observation.clock.map(clock => `Tick ${clock.tick}`).join(' · ') : 'Clock unavailable' : 'Authored state · no runtime history'}{observation?.partial ? ' · Partial source' : ''}</span>
    <div class="observer-source-actions"><button onclick={onExample}>Bundled example</button>{#if targetName}{#if source === 'file'}<button onclick={onConnect}>Connect to {targetName}</button>{:else}<button onclick={onDisconnect}>Return to file</button>{#if connectionState.status !== 'ready' && connectionState.status !== 'connecting'}<button onclick={onReconnect}>Reconnect</button>{/if}{/if}{/if}</div>
  </div>
  {#if error}<p role="alert">{error}</p>{/if}
  {#if loading}<p role="status">Reading the source through the SDK…</p>{/if}
  <div class="observer-workspace" id="workspace">
    <aside class="observer-navigation" aria-label="Explore the world">
      <p class="observer-label">Explore</p>
      <button aria-current={section === 'overview' ? 'page' : undefined} class:active={section === 'overview'} onclick={() => navigate('overview')}><span class="observer-nav-icon" aria-hidden="true">◎</span><span>Overview<small>Follow the connections</small></span></button>
      {#each observation?.collections ?? [] as collection}<button aria-current={section === collection ? 'page' : undefined} class:active={section === collection} onclick={() => navigate(collection)}><span class="observer-nav-icon" aria-hidden="true">◇</span><span>{words(collection)}<small>{(counts.get(collection) ?? 0)} {(counts.get(collection) ?? 0) === 1 ? 'source entry' : 'source entries'}</small></span></button>{/each}
      <div class="observer-scope"><span class="observer-label">Source & scope</span><p>{source === 'file' ? 'This file only. Includes and dependencies are not resolved.' : 'Counts cover received rows. Zero can mean restricted visibility. Event history is outside this view.'}</p><details><summary>Coverage</summary>{#each observation?.coverage ?? [] as coverage}<p><strong>{words(coverage.family)}</strong><small>{coverage.state}{coverage.reason ? ` · ${coverage.reason}` : ''}</small></p>{:else}<p>No coverage available.</p>{/each}</details></div>
    </aside>
    <main class="observer-main">
      <label class="observer-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Search the source" placeholder="Search names, descriptions, tags and fields…" bind:value={query} oninput={() => page = 0}/><span class="observer-search-scope">{section === 'overview' ? 'All entries' : words(section)}</span></label>
      <div class="observer-heading"><p class="observer-label">{observation?.name ?? 'World observer'} / {words(section)}</p><h1>{section === 'overview' ? observation?.name ?? 'Choose a source' : words(section)}</h1></div>
      {#if !observation}<p>{source === 'live' ? connectionState.status === 'connecting' ? 'Waiting for the configured world.' : 'World data is unavailable. Reconnect or return to the authored file.' : loading ? 'Preparing the source.' : 'Open a manifest to explore its contents.'}</p>{:else}
        {#if section === 'overview' && !query}
          <p class="observer-intro">{observation.origin === 'file' ? 'Follow the objects and their declared relationships in this authored source.' : 'Follow links between visible records. A missing link may mean the other record is outside your view.'}</p>
          <div class="observer-summary">{#each observation.collections as collection}<button onclick={() => navigate(collection)}><span class="observer-label">{words(collection)}</span><strong>{(counts.get(collection) ?? 0)}</strong><small>Explore entries <span>→</span></small></button>{/each}</div>
        {/if}
        <section class="observer-context" aria-label="Source context"><div class="observer-context-head"><h2>{query ? 'Search results' : section === 'overview' ? 'Source relationships' : words(section)}</h2><div class="observer-switch" aria-label="Presentation"><button aria-pressed={view === 'context'} onclick={() => view = 'context'}>Context</button><button aria-pressed={view === 'map'} onclick={() => view = 'map'}>Map</button></div></div>
          {#if view === 'map'}
            {#if mapContext && source === 'live' && connectionState.status === 'ready'}
              <MapPanel {...mapContext} frame={connectionState.frame} onSelect={selectRecord}/>
            {:else}
            <div class="observer-map-placeholder"><span aria-hidden="true">◇</span><h3>No map source configured</h3><p>A spatial view requires a map gateway and world context.</p><small>The shared map component is available through the package dependency. No positions are inferred from relationships.</small></div>
            {/if}
          {:else if section === 'overview' && !query && selected}
            <div class="observer-context-selection"><span class="observer-label">{words(selected.collection)} / {words(selected.kind)}</span><h2>{selected.label}</h2>{#if selected.description}<p>{selected.description}</p>{/if}<div class="observer-neighbors">{#each neighbors.slice(0, 8) as neighbor, i}<button onclick={() => choose(neighbor.subject, true)}><small>{neighbor.outbound ? '→' : '←'} {words(neighbor.label)}</small><strong>{neighbor.subject.label}</strong><small>{words(neighbor.subject.kind)}</small></button>{:else}<p class="observer-caption">No relationships were supplied for this entry.</p>{/each}</div>{#if neighbors.length > 8}<p class="observer-caption">Showing 8 of {neighbors.length} relationships. All are available in the selection panel.</p>{/if}</div>
            <p class="observer-caption">Declared relationships · layout does not represent map coordinates</p>
          {:else}
            <div class="observer-results"><p role="status" class="observer-caption">{filtered.length} matching source entries</p>{#each visible as subject}<button class:selected={selected?.key === subject.key} aria-pressed={selected?.key === subject.key} onclick={() => choose(subject, true)}><span><small>{words(subject.kind)}</small><strong>{subject.label}</strong>{#if subject.description}<small>{subject.description}</small>{/if}</span><span aria-hidden="true">→</span></button>{:else}<p>No matching entries in this source.</p>{/each}</div>
            {#if filtered.length > 20}<div class="observer-pagination"><button disabled={currentPage === 0} onclick={() => page = Math.max(0, currentPage - 1)}>Previous</button><span>{currentPage + 1} / {Math.ceil(filtered.length / 20)}</span><button disabled={(currentPage + 1) * 20 >= filtered.length} onclick={() => page = currentPage + 1}>Next</button></div>{/if}
          {/if}
        </section>
        {#if section === 'overview' && !query}<section class="observer-browse"><div class="observer-section-heading"><h2>Explore the source</h2><span class="observer-label">{subjects.length} entries</span></div><div class="observer-results">{#each subjects.slice(0, 6) as subject}<button onclick={() => choose(subject, true)}><span><small>{words(subject.collection)} / {words(subject.kind)}</small><strong>{subject.label}</strong></span><span aria-hidden="true">→</span></button>{/each}</div></section>{/if}
      {/if}
    </main>
    <aside class="observer-inspector" aria-label="Selection" tabindex="-1" bind:this={inspector}>
      {#if selected}<p class="observer-label">Selection / {words(selected.kind)}</p><h2>{selected.label}</h2>{#if selected.description}<div class="observer-description"><Markdown source={selected.description}/></div>{/if}
        <div class="observer-depth" aria-label="Detail level"><button aria-pressed={depth === 'meaning'} onclick={() => depth = 'meaning'}>Meaning</button><button aria-pressed={depth === 'data'} onclick={() => depth = 'data'}>Record</button></div>
        {#if depth === 'data'}<p class="observer-caption">Original source fields · {selected.kind}</p><pre>{format(selected.record)}</pre>{:else}
          {#if selected.tags.length}<section><h3>Tags</h3><div class="observer-tags">{#each selected.tags as tag}<code>{tag}</code>{/each}</div></section>{/if}
          <section><h3>Properties</h3><dl class="observer-properties">{#each Object.entries(selected.fields) as [key, value]}<div><dt>{words(key)}</dt><dd>{typeof value === 'string' ? value : format(value)}</dd></div>{:else}<p class="observer-caption">No properties supplied.</p>{/each}</dl></section>
          <section><h3>Relationships</h3>{#each neighbors as neighbor}<button class="observer-link" onclick={() => choose(neighbor.subject)}><span>{neighbor.outbound ? '→' : '←'} {words(neighbor.label)}</span><strong>{neighbor.subject.label}</strong></button>{:else}<p class="observer-caption">No relationships supplied by this source.</p>{/each}</section>
        {/if}
        <button class="observer-explain" bind:this={helpTrigger} onclick={openDocumentation}>Meaning & documentation <span>↗</span></button><p class="observer-caption">Package guides and API reference</p>
      {:else}<p class="observer-label">Selection</p><h2>Explore an entry</h2><p class="observer-description">Select an object to read its source description, properties and relationships.</p><button class="observer-explain" bind:this={helpTrigger} onclick={openDocumentation}>Browse documentation ↗</button>{/if}
    </aside>
  </div>
  <div class="observer-footer">{#if observation?.attribution}<span><a href={observation.attribution.source} target="_blank" rel="noopener noreferrer">{observation.attribution.title} · {observation.attribution.author}</a> · <a href={observation.attribution.licenseUrl} target="_blank" rel="noopener noreferrer">{observation.attribution.license}</a></span>{/if}<span>{source === 'file' ? 'Files stay in this browser.' : 'Anonymous connection. This viewer sends no game actions.'}</span><span>Source → objects → relationships → records → explanation</span></div>
  {#if help}<section class="observer-docs" aria-label="Documentation"><div class="observer-docs-heading"><div><p class="observer-label">Explain the selection</p><h2 tabindex="-1" bind:this={helpHeading}>Meaning & documentation</h2></div><button onclick={closeHelp}>Close ×</button></div>
    <p class="observer-caption">Package reference, independent of world state. Guides: {documentationVersions.authorTools} · Manifest: {documentationVersions.worldManifest} · API: {documentationVersions.bindings}. These versions describe the packaged contracts, not feature availability in the selected world.</p>
    {#if docsState === 'error'}<p role="alert">Documentation could not be loaded.</p><button onclick={loadDocumentation}>Try again</button>{:else if !docs}<p role="status">Loading package documentation…</p>{:else}
      <div class="observer-docs-grid"><div><h3>Guides & API</h3><label>Search documentation<input type="search" bind:value={docsQuery} oninput={() => { guideId = ''; apiId = ''; }}/></label>{#each guideHits as hit}<button class="observer-doc-hit" onclick={() => { guideId = hit.item.id; apiId = ''; }}><strong>{hit.item.title}</strong><small>{hit.item.summary}</small><small>{docs.guides.authoringDocMetadata(hit.item.id)?.content_status ?? 'Status not stated'}</small></button>{/each}{#each apiHits as hit}<button class="observer-doc-hit" onclick={() => { apiId = `${hit.group}/${hit.id}`; guideId = ''; }}><strong>{hit.id}</strong><small>{words(hit.group)} · {hit.summary ?? ''}</small></button>{/each}{#if !guideHits.length && !apiHits.length}<p>No matching package documentation.</p>{/if}</div><article>{#if guide}<span class="observer-label">Guide / {docs.guides.authoringDocMetadata(guide.id)?.content_status ?? 'Status not stated'}</span><h3>{guide.title}</h3><Markdown source={guide.body}/>{:else if api}<span class="observer-label">{words(api.group)} / {api.id}</span><h3>{api.summary ?? api.id}</h3><Markdown source={api.description ?? ''}/>{#each Object.entries(api.sections ?? {}) as [title, body]}<h3>{title}</h3><Markdown source={body}/>{/each}{#if api.columns?.length}<h3>Columns</h3>{#each api.columns as column}<p><code>{column}</code></p>{/each}{/if}{#if api.params?.length}<h3>Parameters</h3>{#each api.params as parameter}<p><code>{parameter}</code></p>{/each}{/if}{:else}<h3>Explore the reference</h3><p>Choose a guide or an API entry. Reference text describes a contract; it does not establish a fact about the selected world.</p>{/if}</article></div>
    {/if}
  </section>{/if}
</div>
