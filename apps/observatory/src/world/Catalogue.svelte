<script lang="ts">
  import schema from './catalogue.json';
  let query = $state('');
  let group = $state('');
  let scope = $state('');
  const scopes = [...new Set(schema.entries.map(e=>e.scope))];
  const groups = [...new Set(schema.entries.map(e=>e.group))];
  const matches = $derived(schema.entries.filter(e =>
    (!group || e.group === group) && (!scope || e.scope === scope) &&
    [e.id,e.summary,...e.columns].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
</script>
<main>
  <div class="context"><div><div class="stamp">CLI {schema.cli} · Bindings {schema.bindings}</div><h1>World schema</h1></div></div>
  <p>These are the documented tables and views. Each connection sees only the rows admitted by the world.</p>
  <div class="filters">
    <input type="search" aria-label="Search schema" placeholder="Find a table, view or column" bind:value={query}/>
    <select aria-label="Topic" bind:value={group}><option value="">All topics</option>{#each groups as g}<option>{g}</option>{/each}</select>
    <select aria-label="Visibility" bind:value={scope}><option value="">All types</option>{#each scopes as s}<option>{s}</option>{/each}</select>
  </div>
  <p role="status">{matches.length} of {schema.entries.length} entries · {matches.reduce((n,e)=>n+e.columns.length,0)} columns</p>
  {#each matches as entry (entry.kind+entry.id)}
    <details class="definition">
      <summary><strong>{entry.id}</strong> <span>{entry.scope} · {entry.columns.length} columns</span></summary>
      <div class="stamp">{entry.group}</div><p>{entry.summary}</p>
      <ul>{#each entry.columns as col}<li><code>{col}</code></li>{/each}</ul>
      <code>sk explain {entry.kind} {entry.id} --source files</code>
    </details>
  {:else}<p>Try a shorter search or clear a filter.</p>{/each}
</main>
