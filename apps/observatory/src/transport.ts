import { captureTime, type Capture, type Scenario } from './scenario';
export interface LocalState {
  snapshot: Capture | null;
  availability: 'loading' | 'ready' | 'unavailable';
}

// The scenario validates and projects data before the shell sees it.
// This fixed same-origin path cannot be configured by a scenario or browser URL.
export function watchSnapshots(parseCapture: Scenario['parseCapture'], update: (state: LocalState) => void, fetcher: typeof fetch = fetch) {
  let stopped = false;
  let busy = false;
  let snapshot: Capture | null = null;
  let controller: AbortController | undefined;
  async function read() {
    if (busy || stopped) return;
    busy = true;
    controller = new AbortController();
    const deadline = setTimeout(() => controller?.abort(), 10_000);
    try {
      const response = await fetcher('/observations/latest.json', {
        method: 'GET', cache: 'no-store', credentials: 'omit', redirect: 'error', signal: controller.signal,
      });
      if (!response.ok) throw new Error('Snapshot unavailable');
      const raw = await response.json();
      const now = Date.now();
      const next = parseCapture(raw, now);
      captureTime(next.observedAt, now);
      if (!stopped) {
        snapshot = next;
        update({ snapshot, availability: 'ready' });
      }
    } catch {
      if (!stopped) update({ snapshot, availability: 'unavailable' });
    } finally {
      clearTimeout(deadline);
      busy = false;
    }
  }
  update({ snapshot, availability: 'loading' });
  void read();
  const interval = setInterval(() => void read(), 15_000);
  return () => { stopped = true; clearInterval(interval); controller?.abort(); };
}
