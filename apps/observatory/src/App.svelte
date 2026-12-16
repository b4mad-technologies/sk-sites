<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { observerTarget } from './world/coverage';
  import { createWorldConnection, type ConnectionState } from './world/connection';
  import { createPublicConnection } from './world/public-connection';
  import { observeFrame, type Observation } from './observer/source';
  import Workspace from './observer/Workspace.svelte';

  const target = observerTarget(import.meta.env.VITE_OBSERVER_URL, import.meta.env.VITE_OBSERVER_DB, import.meta.env.DEV);
  const publicMode = import.meta.env.VITE_OBSERVER_PUBLIC_READERS === '1';
  const connection = target ? (publicMode ? createPublicConnection(target) : createWorldConnection(target)) : undefined;
  const mapTarget = observerTarget(import.meta.env.VITE_OBSERVER_MAP_ORIGIN, import.meta.env.VITE_OBSERVER_MAP_WORLD, import.meta.env.DEV);
  const mapContext = target && mapTarget
    ? { origin: mapTarget.url, slug: mapTarget.db } : undefined;
  let connectionState = $state<ConnectionState>({ status: 'disconnected', frame: null });
  let observation = $state.raw<Observation>();
  const unsubscribe = connection?.subscribe(state => {
    connectionState = state;
    observation = state.status === 'ready' ? observeFrame(state.frame) : undefined;
  });
  // Only public discovery starts automatically. The session client stays opt-in.
  onMount(() => { if (publicMode) connection?.connect(); });
  onDestroy(() => { unsubscribe?.(); connection?.stop(); });
</script>

<Workspace {observation} {connectionState} {mapContext} targetName={target?.db}
  onReader={id => connection?.select?.(id)} onConnect={() => connection?.connect()}
  onDisconnect={() => connection?.stop()} onReconnect={() => connection?.reconnect()}/>
