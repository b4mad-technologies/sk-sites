<script lang="ts">
  import { tick } from 'svelte';
  import first from '../world/first-cell.toml?raw';
  import { readWorld, format, type Entry } from '../world/model';
  import './mock.css';
  import { documentationVersions } from '../observer/documentation';

  const world = readWorld(first);
  const groups = [
    { id: 'world', icon: '◎', label: 'Die Welt', note: 'Zusammenhänge', kinds: ['bundles'] },
    { id: 'places', icon: '◇', label: 'Orte & Räume', note: 'Wo etwas ist', kinds: ['place_nodes', 'place_graphs'] },
    { id: 'things', icon: '◈', label: 'Dinge & Körper', note: 'Was die Welt bewohnt', kinds: ['entities'] },
    { id: 'behavior', icon: '↝', label: 'Verhalten', note: 'Was geschehen kann', kinds: ['action_definitions', 'capability_definitions'] },
    { id: 'definitions', icon: '≡', label: 'Definitionen', note: 'Wie die Welt funktioniert', kinds: ['resource_definitions', 'object_state_definitions', 'niche_definitions'] },
  ];
  let section = $state('world');
  let query = $state('');
  let selected = $state(world.entries.find(e => e.kind === 'entities')!);
  let view = $state('context');
  let depth = $state('meaning');
  let help = $state(false);
  let helpHeading = $state<HTMLElement>();
  let helpTrigger: HTMLButtonElement;
  let docsQuery = $state('reading a world');
  let docs = $state<Awaited<ReturnType<typeof loadDocs>>>();
  let docsError = $state(false);
  let guideId = $state('');
  let tableId = $state('entity');
  const category = $derived(groups.find(g => g.id === section)!);
  const matches = $derived(world.entries.filter(e => (query.trim()
    ? `${e.label} ${e.kind} ${format(e.row)}`.toLowerCase().includes(query.trim().toLowerCase())
    : category.kinds.includes(e.kind))));
  const guideHits = $derived(docs?.guides.queryAuthoringDocs(docsQuery, 6) ?? []);
  const guide = $derived(docs?.guides.getAuthoringDoc(guideId));
  const table = $derived(docs?.tables[tableId]);
  const kindLabels: Record<string, string> = {
    bundles: 'Welt', place_nodes: 'Ort', place_graphs: 'Raum', entities: 'Körper', actors: 'Akteur',
    action_definitions: 'Handlung', capability_definitions: 'Fähigkeit', resource_definitions: 'Ressource',
    object_state: 'Zustand', object_state_definitions: 'Zustandsdefinition', niche_definitions: 'Handlungskontext',
  };
  const tableNames: Record<string, string> = {
    entities: 'entity', actors: 'actor', place_nodes: 'place_node', place_graphs: 'place_graphs',
    action_definitions: 'action_definition', capability_definitions: 'capability_definition',
    resource_definitions: 'resource_definition', object_state_definitions: 'object_state_definition',
    object_state: 'object_state', bundles: 'bundle', niche_definitions: 'niche_definition',
  };
  const chain = [
    { title: 'Fähigkeit', kind: 'capability_definitions', copy: 'Nahrung aufnehmen können' },
    { title: 'Angebot', kind: 'affordance_templates', copy: 'Feed Self entdecken' },
    { title: 'Handlung', kind: 'action_definitions', copy: 'Versuch prüfen und auflösen' },
    { title: 'Konsequenz', kind: 'consequence_templates', copy: 'Energiereserve erhöhen' },
  ];
  function choose(entry: Entry) { selected = entry; depth = 'meaning'; }
  function pick(kind: string) { const entry = world.entries.find(e => e.kind === kind); if (entry) choose(entry); }
  function navigate(id: string) { section = id; query = ''; view = 'context'; }
  async function loadDocs() {
    const [guides, api] = await Promise.all([
      import('@spellkave/author-tools/docs'), import('@spellkave/bindings/world.docs.json'),
    ]);
    return { guides, tables: api.default.tables as Record<string, { summary?: string; description?: string }> };
  }
  async function explain() {
    tableId = tableNames[selected.kind] ?? selected.kind;
    docsQuery = selected.kind === 'entities' ? 'reading a world' : selected.kind === 'place_nodes' ? 'place graph occupancy' : 'behavior composition';
    guideId = ''; help = true;
    await tick(); helpHeading?.focus();
    if (!docs) { try { docsError = false; docs = await loadDocs(); } catch { docsError = true; } }
  }
  async function closeHelp() { help = false; await tick(); helpTrigger?.focus(); }
</script>

<svelte:window onkeydown={event => { if (help && event.key === 'Escape') void closeHelp(); }}/>
<svelte:head><title>First Cell · Observatory Layout Study</title><meta name="robots" content="noindex"/></svelte:head>
<div class="observatory-mock">
  <a class="mock-skip" href="#workspace">Zum Arbeitsbereich</a>
  <header class="mock-header">
    <a class="mock-brand" href="/" aria-label="Observatory Start"><span aria-hidden="true">✧</span><div>Spellkave<small>Observatory</small></div></a>
    <div class="mock-world"><span class="mock-label">Gewählte Welt</span><strong>First Cell</strong></div>
    <div class="mock-source"><span class="mock-dot"></span><div>Manifest · Beispielwelt<small>Keine Live-Verbindung · kein Tick verfügbar</small></div></div>
    <a class="mock-old" href="/">Generic observer ↗</a>
  </header>
  <div class="mock-study"><span class="mock-label">Layoutstudie / 01</span><span>Von der Welt zur Erklärung. Klickbarer Entwurf mit dem vorhandenen First-Cell-Manifest.</span><span class="mock-badge">Mock</span></div>
  <div class="mock-workspace" id="workspace">
    <aside class="mock-navigation" aria-label="Welt erkunden">
      <p class="mock-label">Erkunden</p>
      {#each groups as group, i}
        {#if i === 3}<p class="mock-label mock-understand">Verstehen</p>{/if}
        <button class:active={section === group.id} aria-current={section === group.id ? 'page' : undefined} onclick={() => navigate(group.id)}>
          <span class="mock-nav-icon" aria-hidden="true">{group.icon}</span><span>{group.label}<small>{group.note}</small></span>
        </button>
      {/each}
      <div class="mock-scope"><span class="mock-label">Diese Quelle</span><p>Ein Manifest. Ein Ort.<br/>Ein Körper mit Akteur.</p><small>Beschreibt den entworfenen Anfangszustand. Laufzeit, Sichtumfang und Ereignisse sind hier nicht angeschlossen.</small></div>
    </aside>
    <main class="mock-main">
      <label class="mock-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Welt durchsuchen" placeholder="Orte, Dinge, Verhalten oder Begriffe suchen …" bind:value={query}/><span class="mock-search-scope">Manifest</span></label>
      <div class="mock-heading"><div><p class="mock-label">First Cell / {category.label}</p><h1>{query ? 'Die Welt durchsuchen' : section === 'world' ? 'Eine kleine Welt. Ein Zusammenhang.' : category.label}</h1></div></div>
      {#if section === 'world' && !query}
        <p class="mock-intro">Eine Zelle lebt im Wasser. Sie kann Nahrung aufnehmen und damit ihre Energiereserve füllen. Erkunde, wie Ort, Körper und Verhalten zusammenhängen.</p>
        <div class="mock-summary">
          <button onclick={() => navigate('places')}><span class="mock-label">Orte</span><strong>1</strong><small>Pool in Still Water <span>→</span></small></button>
          <button onclick={() => navigate('things')}><span class="mock-label">Körper</span><strong>1</strong><small>Cell <span>→</span></small></button>
          <button onclick={() => navigate('behavior')}><span class="mock-label">Verhalten</span><strong>1</strong><small>Feed Self <span>→</span></small></button>
        </div>
      {/if}
      <section class="mock-context" aria-label="Zusammenhang">
        <div class="mock-context-head"><h2>{query ? 'Suchergebnisse' : 'Die Welt im Zusammenhang'}</h2><div class="mock-switch" aria-label="Darstellung"><button aria-pressed={view === 'context'} onclick={() => view = 'context'}>Zusammenhang</button><button aria-pressed={view === 'map'} onclick={() => view = 'map'}>Karte</button></div></div>
        {#if view === 'map'}
          <div class="mock-map-placeholder"><span aria-hidden="true">◇</span><h3>Hier wird die Welt räumlich sichtbar.</h3><p>Die Karte wird aus der Map-Anwendung wiederverwendet.</p><code>@spellkave/map-canvas</code><small>Platzhalter · Gateway und Kartenquelle noch nicht angeschlossen.<br/>Die Positionen der Zusammenhangsansicht sind keine Koordinaten.</small></div>
        {:else if section === 'world' && !query}
          <div class="mock-relations">
            <button class="mock-node mock-place" class:chosen={selected.kind === 'place_nodes'} onclick={() => pick('place_nodes')}><span class="mock-label">Ort</span><strong>Pool</strong><small>Still Water</small></button>
            <div class="mock-connector"><span>beherbergt</span><span aria-hidden="true">↓</span></div>
            <button class="mock-node mock-body" class:chosen={selected.kind === 'entities'} onclick={() => pick('entities')}><span class="mock-label">Körper mit Akteur</span><strong>Cell</strong><small>Eine Zelle im Wasser</small></button>
            <div class="mock-branches"><button onclick={() => pick('object_state')}><span class="mock-label">Hat Zustand</span><strong>Energy <span>0 / 1</span></strong></button><button onclick={() => pick('action_definitions')}><span class="mock-label">Hat definiertes Verhalten</span><strong>Feed Self <span>→</span></strong></button></div>
          </div>
          <p class="mock-caption">Semantischer Zusammenhang aus dem Manifest · keine räumliche Projektion</p>
        {:else}
          <div class="mock-results"><p class="mock-caption">{matches.length} Einträge im Manifest</p>{#each matches as entry}<button class:selected={selected.key === entry.key} onclick={() => choose(entry)}><span><small>{kindLabels[entry.kind] ?? entry.kind.replaceAll('_', ' ')}</small><strong>{entry.label}</strong></span><span aria-hidden="true">→</span></button>{:else}<p>Keine passenden Einträge. Versuche einen anderen Begriff.</p>{/each}</div>
        {/if}
      </section>
      <section class="mock-behavior" aria-label="Verhalten verstehen"><div class="mock-section-heading"><h2>Vom Können zur Konsequenz</h2><span class="mock-label">Definierte Regeln</span></div><div class="mock-chain">{#each chain as step, i}<button onclick={() => pick(step.kind)}><small>0{i + 1} / {step.title}</small><strong>{step.copy}</strong><span aria-hidden="true">→</span></button>{/each}</div><p class="mock-caption">Ein definiertes Angebot bestätigt weder aktuelle Zulassung noch eine ausgeführte Handlung.</p></section>
    </main>
    <aside class="mock-inspector" aria-label="Auswahl">
      <p class="mock-label">Auswahl / {kindLabels[selected.kind] ?? selected.kind.replaceAll('_', ' ')}</p><h2>{selected.label}</h2>
      <p class="mock-description">{String(selected.row.description ?? (selected.kind === 'entities' ? 'Ein Körper in dieser Welt. Der zugehörige Akteur handelt durch ihn.' : 'Ein Bestandteil des First-Cell-Manifests.'))}</p>
      <div class="mock-depth" aria-label="Erklärungstiefe"><button aria-pressed={depth === 'meaning'} onclick={() => depth = 'meaning'}>Bedeutung</button><button aria-pressed={depth === 'data'} onclick={() => depth = 'data'}>Datensätze</button></div>
      {#if depth === 'data'}<p class="mock-caption">Unveränderte Felder aus dem Manifest · {selected.kind}</p><pre>{format(selected.row)}</pre>
      {:else}
        {#if selected.kind === 'entities' || selected.kind === 'object_state'}
          <section><h3>Zustand</h3><div class="mock-energy"><span>Energiereserve</span><strong>0 <small>/ 1</small></strong></div><div class="mock-meter"><span></span></div><small>Anfangswert im Manifest · nicht live beobachtet</small></section>
          <section><h3>Beziehungen</h3><button class="mock-link" onclick={() => pick('place_nodes')}><span>Liegt in</span><strong>Pool →</strong></button><button class="mock-link" onclick={() => pick('actors')}><span>Handelt durch diesen Körper</span><strong>Akteur Cell →</strong></button><button class="mock-link" onclick={() => pick('action_definitions')}><span>Definiertes Verhalten</span><strong>Feed Self →</strong></button></section>
        {:else if selected.kind === 'place_nodes' || selected.kind === 'place_graphs'}
          <section><h3>Hier vorhanden</h3><button class="mock-link" onclick={() => pick('entities')}><span>Körper mit Akteur</span><strong>Cell →</strong></button><p class="mock-caption">Platzierung im Manifest. Keine Aussage über die aktuelle Belegung.</p></section>
        {:else if selected.kind === 'action_definitions' || selected.kind === 'affordance_templates' || selected.kind === 'capability_definitions'}
          <section><h3>Verhalten verstehen</h3><p>Die Zelle besitzt die Fähigkeit, Nahrung aufzunehmen. Die definierte Regel prüft Fähigkeit und Energiereserve.</p><button class="mock-link" onclick={() => pick('consequence_templates')}><span>Bei Erfolg</span><strong>Konsequenz →</strong></button><p class="mock-caption">Definition, kein aktuelles Handlungsangebot. Der Mock führt nichts aus.</p></section>
        {:else if selected.kind === 'consequence_templates' || selected.kind === 'consequence_frame_writes'}
          <section><h3>Definierte Wirkung</h3><p>Die Erfolgsregel erhöht die Energiereserve des handelnden Körpers um eins.</p><button class="mock-link" onclick={() => pick('object_state')}><span>Betroffener Zustand</span><strong>Energy →</strong></button><button class="mock-link" onclick={() => pick('consequence_frame_writes')}><span>Technische Umsetzung</span><strong>ModifyResource →</strong></button><p class="mock-caption">Beschreibt eine Regel. Es wurde keine Wirkung ausgeführt oder beobachtet.</p></section>
        {:else if selected.kind === 'resource_definitions' || selected.kind === 'object_state_definitions'}
          <section><h3>Was dieser Wert bedeutet</h3><p>Energy beschreibt die Energiereserve der Zelle: null ist leer, eins ist voll.</p><button class="mock-link" onclick={() => pick('object_state')}><span>Anfangszustand</span><strong>Energy · 0 →</strong></button><button class="mock-link" onclick={() => pick('action_definitions')}><span>Veränderung durch</span><strong>Feed Self →</strong></button></section>
        {:else if selected.kind === 'actors'}
          <section><h3>Akteur und Körper</h3><p>Der Akteur handelt durch den Körper Cell. Die Akteursdefinition allein belegt keine aktuelle menschliche Steuerung.</p><button class="mock-link" onclick={() => pick('entities')}><span>Zugehöriger Körper</span><strong>Cell →</strong></button></section>
        {:else}<section><h3>Einordnung</h3><p>Dieser Eintrag beschreibt einen Teil der Welt. Die Datensatzansicht zeigt die dazugehörigen Felder.</p><button class="mock-link" onclick={() => pick('entities')}><span>Zurück zum Körper</span><strong>Cell →</strong></button></section>{/if}
        <section><h3>Geschehen</h3><p class="mock-empty">Keine Ereignisquelle angeschlossen.</p><small>Aus dem Manifest lässt sich keine vergangene Aktivität ableiten.</small></section>
      {/if}
      <button class="mock-explain" bind:this={helpTrigger} onclick={explain}>Bedeutung & Dokumentation <span>↗</span></button><p class="mock-caption">Guides und Tabellenreferenz aus Packages</p>
    </aside>
  </div>
  <div class="mock-footer"><span>Layoutstudie · First Cell von Spellkave contributors</span><span>Manifest → Zusammenhang → Regeln → Datensätze → Erklärung</span></div>
  {#if help}
    <section class="mock-docs" aria-label="Dokumentation"><div class="mock-docs-heading"><div><p class="mock-label">Nachschlagen, ohne den Zusammenhang zu verlieren</p><h2 tabindex="-1" bind:this={helpHeading}>Bedeutung & Dokumentation</h2></div><button onclick={closeHelp}>Schließen ×</button></div>
      <p class="mock-caption">Package reference, independent of world state. Guides: {documentationVersions.authorTools} · Manifest: {documentationVersions.worldManifest} · API: {documentationVersions.bindings}.</p>
      {#if docsError}<p role="alert">Dokumentation konnte nicht geladen werden.</p><button onclick={explain}>Erneut versuchen</button>{:else if !docs}<p role="status">Package-Dokumentation wird geladen …</p>{:else}
        <div class="mock-docs-grid"><div><h3>Guides & Begriffe</h3><label>Dokumentation durchsuchen<input type="search" bind:value={docsQuery}/></label>{#each guideHits as hit}<button class="mock-doc-hit" onclick={() => guideId = hit.item.id}><strong>{hit.item.title}</strong><small>{hit.item.summary}</small></button>{:else}<p>Keine passenden Guides in dieser Package-Version.</p>{/each}</div><article>{#if guide}<button onclick={() => guideId = ""}>← Zur Tabellenreferenz</button><span class="mock-label">Guide aus dem Package</span><h3>{guide.title}</h3><div class="mock-doc-body">{guide.body}</div>{:else}<span class="mock-label">Technische Grundlage / {tableId}</span><h3>{table?.summary ?? 'Keine Tabellenzuordnung im Mock'}</h3><div class="mock-doc-body">{table?.description ?? 'Für diesen Manifest-Eintrag ist noch keine Zuordnung zur Laufzeitreferenz hinterlegt.'}</div><p class="mock-caption">Originaldokumentation aus @spellkave/bindings. Passende Guides lassen sich über die Suche öffnen.</p>{/if}</article></div>
      {/if}
    </section>
  {/if}
</div>
