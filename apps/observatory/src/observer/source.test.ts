import { expect, test } from 'vitest';
import type { ExplorationSnapshot } from '@spellkave/author-tools';
import { identity, manifestObservation, observeFrame } from './source';
import { indexWorld } from '../world/model';
import type { WorldFrame } from '../world/connection';

const snapshot: ExplorationSnapshot = {
  source: { source: 'workspace', source_id: 'test', world: null, world_instance: null, connection_epoch: 'file', source_epoch: 'one', projection_version: 'exploration-v1', coverage: [] },
  rows: [{ collection: 'instances', kind: 'entities', id: 'moss', bundle: 'garden', label: 'Moss', description: 'A source description.', tags: ['plant'], fields: { moisture: 4 }, context: [] }],
  relations: [], fields: {}, collections: { entities: 'instances' }, bundles: [{ bundle: 'garden', title: 'Garden' }],
};

test('source semantics stay SDK-owned while unsupported rows and exact values remain inspectable', () => {
  const observation = manifestObservation({
    schema_version: '1.0.0', bundles: [{ bundle_id: 'garden', depends_on: ['other'] }],
    entities: [{ bundle_id: 'garden', entity_key: 'moss', moisture: 4, extra: 9223372036854775807n }],
    alien_sensors: [{ sensor_name: 'humidity', reading: 7 }],
  }, snapshot, 'garden.toml', { entities: 'entity_key' }, {});
  const moss = observation.subjects.find(subject => subject.key === identity(snapshot.rows[0]!))!;
  expect(moss.label).toBe('Moss');
  expect(moss.fields).toEqual({ moisture: 4 });
  expect(moss.record.extra).toBe(9223372036854775807n);
  expect(observation.subjects.some(subject => subject.kind === 'alien_sensors' && subject.collection === 'records')).toBe(true);
  expect(observation.partial).toBe(true);
  expect(observation.name).toBe('Garden');
  expect(observation.relations).toEqual([]);
});

test('identical authored identifiers in different bundles retain their own source records', () => {
  const second = { ...snapshot.rows[0]!, bundle: 'another' };
  const observation = manifestObservation({ entities: [
    { bundle_id: 'garden', entity_key: 'moss', value: 1 }, { bundle_id: 'another', entity_key: 'moss', value: 2 },
  ] }, { ...snapshot, rows: [...snapshot.rows, second] }, 'file', { entities: 'entity_key' }, {});
  expect(observation.subjects.map(subject => subject.record.value)).toEqual([1, 2]);
});

test('live records never acquire file-only semantic categories, guessed relationships or complete coverage', () => {
  const world = indexWorld({ entities: [{ entity_id: 7, name: 'Unknown body', owned_by_entity_id: 4 }] }, 'live', true);
  const observation = observeFrame({ world, actors: [], places: [], clock: [], coverage: { entities: { table: 'entity', rows: 1 } } } as unknown as WorldFrame);
  expect(observation.collections).toEqual(['records']);
  expect(observation.subjects[0]?.table).toBe('entity');
  expect(observation.relations).toEqual([]);
  expect(observation.clock).toEqual([]);
  expect(observation.coverage.every(coverage => coverage.state !== 'complete')).toBe(true);
});
