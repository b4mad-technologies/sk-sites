import { projectPublicFrame, publicReaders, type PublicReader } from '@spellkave/world-client';
import type { ConnectionState, WorldConnection, WorldTarget } from './connection';

/** Discover on explicit connect. Only one request may supply the next frame. */
export function createPublicConnection(target: WorldTarget, api = publicReaders(target)): WorldConnection {
  let state: ConnectionState = { status: 'disconnected', frame: null };
  const listeners = new Set<(state: ConnectionState) => void>();
  let active: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function publish(next: ConnectionState) {
    state = next;
    for (const listener of listeners) {
      if (state !== next) break;
      listener(next);
    }
  }
  function cancel() {
    active?.abort();
    active = undefined;
    clearTimeout(timer);
  }
  function start(selected?: string, known?: readonly PublicReader[]) {
    cancel();
    const controller = active = new AbortController();
    const signal = controller.signal;
    let readers = known;
    async function refresh() {
      if (signal.aborted) return;
      const deadline = setTimeout(() => {
        if (signal.aborted) return;
        cancel();
        publish({ status: 'unavailable', frame: null, reason: 'timeout' });
      }, 15_000);
      signal.addEventListener('abort', clearDeadline, { once: true });
      function clearDeadline() { clearTimeout(deadline); }
      try {
        readers ??= await api.discover(signal);
        if (signal.aborted) return;
        if (!readers.length) return publish({ status: 'closed', readers, frame: null });
        if (!selected && readers.length === 1) selected = readers[0]!.id;
        if (!selected) return publish({ status: 'choose', readers, frame: null });
        const frame = await api.read(selected, signal);
        if (signal.aborted) return;
        publish({ status: 'ready', frame: projectPublicFrame(frame, target.db), readers, selected });
        if (!signal.aborted) timer = setTimeout(refresh, 3000);
      } catch {
        if (!signal.aborted) publish({ status: 'unavailable', frame: null, reason: 'connection' });
      } finally {
        signal.removeEventListener('abort', clearDeadline);
        clearDeadline();
      }
    }
    publish({ status: 'connecting', frame: null, readers, selected });
    void refresh();
  }
  return {
    snapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
      return () => { listeners.delete(listener); };
    },
    connect: () => start(),
    reconnect: () => start(),
    select(id) {
      if (state.readers?.some(reader => reader.id === id)) start(id, state.readers);
    },
    stop() {
      cancel();
      publish({ status: 'disconnected', frame: null });
    },
  };
}
