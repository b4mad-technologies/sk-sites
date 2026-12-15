import recorded from '../../../observations/first-life.json';

export const moments = recorded;
export const stories: Record<string, { label: string; title: string; text: string }> = {
  empty: { label: 'Empty world', title: 'Before there was a pool.', text: 'The first inventory found no places and no actors. A world, waiting for its first inhabitant.' },
  arrival: { label: 'First cell', title: 'A small beginning.', text: 'One cell, in one pool. The player took control of Cell and found its energy reserve empty.' },
  fed: { label: 'First meal', title: 'A meal became a change.', text: 'Feed Self succeeded. The cell’s energy rose from zero to one: a full reserve, recorded in the world.' },
  refused: { label: 'Meal refused', title: 'Full means full.', text: 'Another meal was refused. The reserve stayed at one. Even this small world has a limit that holds.' },
  survey: { label: 'Pool check', title: 'Still here. Still full.', text: 'A new inventory confirmed one actor and one place. The player checked Cell again: its energy reserve was still full.' },
};

export interface Snapshot {
  schema: 1;
  observedAt: string;
  actors: number;
  places: number;
  energy: 0 | 1;
}

export function parseSnapshot(value: unknown, now: number): Snapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid snapshot');
  const row = value as Record<string, unknown>;
  const keys = ['schema', 'observedAt', 'actors', 'places', 'energy'];
  if (Object.keys(row).length !== keys.length || !keys.every(key => Object.hasOwn(row, key))) throw new Error('Invalid fields');
  if (row.schema !== 1 || typeof row.observedAt !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.observedAt)) throw new Error('Invalid capture time');
  const captured = Date.parse(row.observedAt);
  if (!Number.isFinite(captured) || new Date(captured).toISOString() !== row.observedAt || captured - now > 5_000) throw new Error('Invalid capture time');
  if (![row.actors, row.places].every(n => typeof n === 'number' && Number.isSafeInteger(n) && n > 0) ||
    (row.energy !== 0 && row.energy !== 1)) throw new Error('Invalid readout');
  return value as Snapshot;
}

export function freshness(snapshot: Snapshot, now: number): 'fresh' | 'stale' {
  return now - Date.parse(snapshot.observedAt) > 90_000 ? 'stale' : 'fresh';
}

export interface LocalState {
  snapshot: Snapshot | null;
  availability: 'loading' | 'ready' | 'unavailable';
}

// One request at a time. Stop aborts in-flight work and fences late responses.
// A slow request skips ticks; capture time, never response time, determines age.
export function watchSnapshots(update: (state: LocalState) => void, fetcher: typeof fetch = fetch) {
  let stopped = false;
  let busy = false;
  let snapshot: Snapshot | null = null;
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
      const next = parseSnapshot(await response.json(), Date.now());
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
