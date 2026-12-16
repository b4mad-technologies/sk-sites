<script lang="ts">
  import { onDestroy } from 'svelte';
  import Archive from './Archive.svelte';
  import Atlas from './world/Atlas.svelte';
  import Catalogue from './world/Catalogue.svelte';
  import first from './world/first-cell.toml?raw';
  import { readWorld, limit } from './world/model';
  import './world/atlas.css';

  const pages = ['World', 'Schema', 'Archive'] as const;
  let page = $state<typeof pages[number]>('World');
  const initial = readWorld(first);
  let world = $state.raw(initial);
  let fileName = $state('');
  let error = $state('');
  let input: HTMLInputElement;
  let generation = 0;
  let live = $state.raw<ReturnType<typeof readWorld>>();
  let connecting = $state(false);
  let stop: (()=>void) | undefined;
  function disconnect() {
    generation++;
    stop?.();
    stop=undefined;
    connecting=false;
    live=undefined;
  }
  onDestroy(disconnect);
  async function connectLocal() {
    if (!import.meta.env.DEV) return;
    disconnect();
    const id=generation;
    error='';
    connecting=true;
    const unavailable=()=>{
      disconnect();
      error='Local connection unavailable. Showing the authored file.';
    };
    try {
      const {watch,localTarget}=await import('./world/local');
      if(id!==generation)return;
      const target=localTarget(import.meta.env.VITE_OBSERVER_URL,import.meta.env.VITE_OBSERVER_DB);
      if(!target) return unavailable();
      stop=watch(target, snapshot=>{
        if(id!==generation) return;
        connecting=false;
        if(!snapshot) return unavailable();
        live=snapshot;
      });
    } catch { if(id===generation) unavailable(); }
  }
  async function load(file?: File) {
    if (!file) return;
    disconnect();
    const id = generation;
    input.value = '';
    try {
      if (file.size > limit) throw new Error();
      const next = readWorld(await file.text());
      if (id !== generation) return;
      world = next;
      fileName = file.name;
      error = '';
      page = 'World';
    } catch {
      if (id === generation) error = 'Could not open this file. Choose a TOML manifest with a bundle, up to 2 MB.';
    }
  }
</script>

<svelte:head><title>World inspector · Spellkave Observatory</title></svelte:head>
<div class="atlas">
  <header class="bar">
    <div class="brand"><svg viewBox="0 0 42 42" width="38" height="38" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="21" cy="21" r="15"/><ellipse cx="21" cy="21" rx="8" ry="20" transform="rotate(42 21 21)"/>
      <path d="M21 6 24 18 36 21 24 24 21 36 18 24 6 21 18 18Z" fill="currentColor"/>
    </svg><div>Spellkave <span>Observatory</span></div></div>
    <nav aria-label="Observatory">{#each pages as p}<button aria-current={page===p?'page':undefined} onclick={()=>{disconnect();page=p}}>{p}</button>{/each}</nav>
    <input type="file" hidden bind:this={input} accept=".toml" onchange={()=>load(input.files?.[0])}/>
    <button class="open" onclick={()=>input.click()}><span aria-hidden="true">＋</span> Open manifest</button>
  </header>
  {#if error}<p role="alert">{error}</p>{/if}
  {#if page==='World'}
    <main>
      <div class="context"><div><div class="stamp">World inspector</div><h1>{live?.name ?? world.name}</h1></div>
        <div class="source"><span class="dot"></span> {#if live}Local connection · Visible rows only{:else}{fileName || 'First Life'} · Authored state{/if}
          {#if import.meta.env.DEV && import.meta.env.VITE_OBSERVER_URL && import.meta.env.VITE_OBSERVER_DB}
            <button onclick={live || connecting ? disconnect : connectLocal}>{live ? 'Disconnect' : connecting ? 'Cancel connection' : 'Connect local world'}</button>
          {/if}
          {#if fileName}<button onclick={()=>{disconnect();world=initial;fileName='';error=''}}>Reset to First Cell</button>{/if}
        </div>
      </div>
      {#if live}<Atlas world={live} connected/>{:else}{#key world}<Atlas {world}/>{/key}{/if}
      {#if !live}<div class="foot">
        <span>{world.partial?'This file only. Includes and dependencies are not loaded.':'Showing the manifest, not a live connection.'} Files stay in this browser.</span>
        {#if !fileName}<a href="https://github.com/b4mad-technologies/sk-content/blob/e7b498b70a54fe6d04ce0e02d93545f9f8bf8908/packages/spellkave-adventure-first-cell/fixtures/manifest.toml">First Cell · Spellkave contributors ↗</a>{/if}
      </div>{/if}
    </main>
  {:else if page==='Schema'}<Catalogue/>{/if}
</div>
{#if page==='Archive'}<Archive/>{/if}
