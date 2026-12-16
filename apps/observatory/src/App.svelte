<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import first from './world/first-cell.toml?raw';
  import exampleCredit from './world/first-cell.source.json';
  import { observerTarget } from './world/coverage';
  import { createWorldConnection, type ConnectionState } from './world/connection';
  import { limit } from './world/model';
  import { observeFrame, observeManifest, type Observation, type Attribution } from './observer/source';
  import Workspace from './observer/Workspace.svelte';

  const target = observerTarget(import.meta.env.VITE_OBSERVER_URL, import.meta.env.VITE_OBSERVER_DB, import.meta.env.DEV);
  const connection = target ? createWorldConnection(target) : undefined;
  const mapTarget = observerTarget(import.meta.env.VITE_OBSERVER_MAP_ORIGIN, import.meta.env.VITE_OBSERVER_MAP_WORLD, import.meta.env.DEV);
  const mapContext = import.meta.env.DEV && mapTarget?.url.startsWith('http://127.0.0.1:')
    ? { origin: mapTarget.url, slug: mapTarget.db } : undefined;
  let connectionState = $state<ConnectionState>({ status: 'disconnected', frame: null });
  let observation = $state.raw<Observation>();
  let fileObservation: Observation | undefined;
  let source = $state<'file' | 'live'>('file');
  let sourceName = $state('Bundled example');
  let loading = $state(true);
  let error = $state('');
  let generation = 0;
  const unsubscribe = connection?.subscribe(state => {
    connectionState = state;
    if (source === 'live') observation = state.status === 'ready' ? observeFrame(state.frame) : undefined;
  });
  onMount(() => { void openText(first, 'Bundled example', exampleCredit); });
  onDestroy(() => { generation++; unsubscribe?.(); connection?.stop(); });

  async function openText(text: string, name: string, attribution?: Attribution) {
    const request = ++generation;
    loading = true; error = '';
    try {
      const next = await observeManifest(text, name);
      next.attribution = attribution;
      if (request !== generation) return;
      source = 'file'; connection?.stop();
      fileObservation = next; observation = next; sourceName = name;
    } catch { if (request === generation) error = 'Could not open this manifest. Choose a TOML file with a bundle, up to 2 MB. Your previous source is retained.'; }
    finally { if (request === generation) loading = false; }
  }
  async function openFile(file: File) {
    const request = ++generation;
    loading = false;
    if (file.size > limit) { error = 'Choose a manifest up to 2 MB. Your previous source is retained.'; return; }
    try {
      const text = await file.text();
      if (request === generation) await openText(text, file.name);
    } catch { if (request === generation) error = 'The file could not be read. Your previous source is retained.'; }
  }
  function connectLocal() {
    generation++; loading = false; error = ''; source = 'live'; observation = undefined;
    connection?.connect();
  }
  function returnToFile() {
    generation++; loading = false; source = 'file'; connection?.stop(); observation = fileObservation;
  }
</script>

<Workspace {observation} {source} {sourceName} {loading} {error} {connectionState} {mapContext}
  targetName={target?.db} onFile={openFile} onExample={() => openText(first, 'Bundled example', exampleCredit)}
  onConnect={connectLocal} onDisconnect={returnToFile} onReconnect={() => connection?.reconnect()}/>
