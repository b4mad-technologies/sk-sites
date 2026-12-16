import { parse } from 'smol-toml';
import { describeVisibleRows } from '@spellkave/author-tools/visible-rows';
import type { ExplorationIdentity, ExplorationSnapshot } from '@spellkave/author-tools';
import type { WorldFrame } from '../world/connection';
import { format, limit, type Row } from '../world/model';

export interface Subject {
  key: string;
  collection: string;
  kind: string;
  label: string;
  description?: string;
  fields: Row;
  tags: readonly string[];
  record: Row;
  /** Exact API identifier supplied by a source, never guessed from a manifest kind. */
  table?: string;
}
export interface Relation { from: string; to: string; label: string; }
export interface Attribution { title: string; author: string; source: string; license: string; licenseUrl: string; }
export interface Observation {
  attribution?: Attribution;
  name: string;
  origin: 'file' | 'live';
  subjects: Subject[];
  relations: Relation[];
  collections: string[];
  coverage: { family: string; state: string; reason?: string }[];
  clock: readonly { tick: string }[];
  partial: boolean;
}
export const words = (value: string) => value.replaceAll('_', ' ').replaceAll('-', ' ');
export const identity = (ref: Omit<ExplorationIdentity, 'collection'> & { collection: string }) => JSON.stringify([ref.collection, ref.kind, ref.bundle ?? '', ref.id]);

/** Use the SDK's own file projection, taxonomy, labels and declared relationships. */
export async function observeManifest(text: string, fileName: string): Promise<Observation> {
  if (new TextEncoder().encode(text).length > limit) throw new Error('File exceeds the size limit.');
  const manifest = parse(text, { integersAsBigInt: 'asNeeded' }) as Row;
  if (!Array.isArray(manifest.bundles) || !manifest.bundles.length) throw new Error('Choose a manifest with a bundle.');
  const [{ projectExplorationManifest }, tooling] = await Promise.all([
    import('@spellkave/author-tools'), import('@spellkave/world-manifest/tooling-browser'),
  ]);
  await tooling.loadBrowserAuthorTooling();
  const projection = await projectExplorationManifest(manifest, {
    source: 'workspace', source_id: fileName, world: null, world_instance: null, connection_epoch: 'file',
  });
  return manifestObservation(manifest, projection, fileName, tooling.ROW_KIND_NATURAL_KEY, tooling.ROW_KIND_STORAGE_KEY);
}

/** The key maps are SDK-owned; unknown kinds remain available as records. */
export function manifestObservation(
  manifest: Row, projection: ExplorationSnapshot, fileName: string,
  natural: Readonly<Record<string, string>>, storage: Readonly<Record<string, readonly string[]>>,
): Observation {
  const records = new Map<string, Row>();
  const header: Row = {};
  const unclassified: Subject[] = [];
  const covered = new Set(projection.rows.map(row => identity(row)));
  for (const [kind, value] of Object.entries(manifest)) {
    if (!Array.isArray(value) || !value.every(row => row && typeof row === 'object' && !Array.isArray(row))) {
      header[kind] = value;
      continue;
    }
    value.forEach((row: unknown, index: number) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return;
      const record = row as Row;
      const id = natural[kind] && typeof record[natural[kind]!] === 'string'
        ? String(record[natural[kind]!])
        : storage[kind]?.every(field => typeof record[field] === 'string')
          ? JSON.stringify(storage[kind]!.map(field => record[field])) : undefined;
      const key = identity({ collection: projection.collections[kind] ?? 'records', kind,
        bundle: typeof record.bundle_id === 'string' ? record.bundle_id : undefined, id: id ?? String(index) });
      records.set(key, record);
      if (!covered.has(key)) unclassified.push({ key, kind, collection: 'records',
        label: String(record.display_name ?? record.name ?? id ?? `${words(kind)} ${index + 1}`),
        fields: record, record, tags: [],
      });
    });
  }
  if (Object.keys(header).length) unclassified.push({ key: 'manifest-header', collection: 'records',
    kind: 'document', label: 'Manifest header', fields: header, record: header, tags: [],
  });
  const subjects: Subject[] = projection.rows.map(row => ({
    key: identity(row), collection: row.collection, kind: row.kind, label: row.label || row.id,
    description: row.description, fields: row.fields, tags: row.tags,
    record: records.get(identity(row)) ?? row.fields,
  }));
  subjects.push(...unclassified);
  const keys = new Set(subjects.map(subject => subject.key));
  return {
    name: projection.bundles?.map(bundle => bundle.title || bundle.bundle).join(' · ') || fileName,
    origin: 'file', subjects,
    relations: projection.relations.map(relation => ({
      from: identity(relation.from), to: identity(relation.to), label: relation.kind,
    })).filter(relation => keys.has(relation.from) && keys.has(relation.to)),
    collections: [...new Set([...Object.values(projection.collections), ...(unclassified.length ? ['records'] : [])])],
    coverage: projection.source.coverage, clock: [],
    partial: Boolean(manifest.include) || (Array.isArray(manifest.bundles) && manifest.bundles.some(
      bundle => bundle && typeof bundle === 'object' && Array.isArray(bundle.depends_on) && bundle.depends_on.length)),
  };
}

/** Keep the SDK annotations and raw records tied to the same received frame. */
export function observeFrame(frame: WorldFrame): Observation {
  const projection = describeVisibleRows(frame.world.entries);
  const subjects: Subject[] = projection.subjects.map(({ entry, collection, label }) => ({
    key: entry.key, collection, kind: entry.kind, label,
    description: typeof entry.row.description === 'string' ? entry.row.description : undefined,
    fields: entry.row, record: entry.row, tags: [],
    table: frame.coverage[entry.kind as keyof typeof frame.coverage]?.table,
  }));
  return {
    name: frame.world.name, origin: 'live', subjects,
    collections: [...new Set(subjects.map(subject => subject.collection))],
    relations: projection.relations,
    coverage: Object.entries(frame.coverage).map(([family, entry]) => ({
      family, state: `${entry.rows} received ${entry.rows === 1 ? 'row' : 'rows'}`, reason: entry.table,
    })),
    clock: frame.clock, partial: true,
  };
}

export function searchSubjects(subjects: readonly Subject[], query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return subjects.filter(subject => {
    const text = `${subject.label} ${subject.kind} ${subject.description ?? ''} ${subject.tags.join(' ')} ${format(subject.record)}`.toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
