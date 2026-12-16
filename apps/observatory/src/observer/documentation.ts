import { dependencies } from '../../package.json';

export const documentationVersions = {
  authorTools: dependencies['@spellkave/author-tools'],
  worldManifest: dependencies['@spellkave/world-manifest'],
  bindings: dependencies['@spellkave/bindings'],
};

/** Package-owned prose and schema; this module owns no table catalogue or guide bodies. */
export async function documentation() {
  const [guides, docs, schema] = await Promise.all([
    import('@spellkave/author-tools/docs'),
    import('@spellkave/bindings/world.docs.json'),
    import('@spellkave/bindings/world.schema.json'),
  ]);
  type Entry = { summary?: string; description?: string; sections?: Record<string, string> };
  type Shape = { columns?: string[]; params?: string[] };
  const entries = (['tables', 'views', 'reducers', 'procedures'] as const).flatMap(group => {
    const prose = docs.default[group] as Record<string, Entry>;
    const shapes = schema.default[group] as unknown as Record<string, Shape>;
    return Object.entries(prose).map(([id, entry]) => ({ id, group, ...entry, ...shapes[id] }));
  });
  return { guides, entries };
}
export type Documentation = Awaited<ReturnType<typeof documentation>>;
