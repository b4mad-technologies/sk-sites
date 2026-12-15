import { captureTime, type Frame, type Scenario } from '../scenario';
import FirstLifeIllustration from './FirstLifeIllustration.svelte';
import FirstLifeDetail from './FirstLifeDetail.svelte';
import recorded from '../../../../observations/first-life.json';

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
  if (row.schema !== 1) throw new Error('Invalid schema');
  captureTime(row.observedAt, now);
  if (![row.actors, row.places].every(n => typeof n === 'number' && Number.isSafeInteger(n) && n > 0) ||
    (row.energy !== 0 && row.energy !== 1)) throw new Error('Invalid readout');
  return value as Snapshot;
}


function frameValues(row: {actors: number; places: number; energy: number | null}): Frame['values'] {
  return [
    {id: 'actors', label: 'Actors', value: row.actors},
    {id: 'places', label: 'Places', value: row.places},
    {id: 'energy', label: 'Energy reserve', value: row.energy ?? '—', unit: '/ 1', wide: true},
  ];
}
const recordings: Frame[] = moments.map((row, i) => ({
  id: String(i + 1), label: stories[row.event]!.label,
  summary: row.actors + ' ' + (row.actors === 1 ? 'actor' : 'actors') + ' · ' + (row.energy === null ? 'no reserve' : 'energy ' + row.energy + '/1'),
  recordedDate: row.date, values: frameValues(row),
  note: {title: stories[row.event]!.title, text: stories[row.event]!.text},
}));
export const firstLife: Scenario = {
  id: 'first-life', name: 'First Life', kicker: 'Evolution study / Chapter 001',
  title: 'Life starts with one cell.',
  description: 'A pool. A cell. A single reserve of energy. Follow the first small changes that became a lasting history.',
  recordTitle: 'The record of a beginning', offlineLabel: 'Recorded replay', recordings,
  guide: 'These five observations came from hosted play. The owner counted places and actors; the player checked the cell’s energy. Counts between inventories carry forward the last known inventory. The illustration explains the record; surrounding marks are water texture, not creatures.',
  Illustration: FirstLifeIllustration, Detail: FirstLifeDetail,
  parseCapture(raw, now) {
    const row = parseSnapshot(raw, now);
    return {id: row.observedAt, label: 'Local capture', summary: 'First Life capture', observedAt: row.observedAt,
      values: frameValues(row), note: {title: 'A capture, held in time.', text: 'Counts and energy describe the capture above. This field of view follows one illustrative cell; it is not a map or a stream of world activity.'}};
  },
};
