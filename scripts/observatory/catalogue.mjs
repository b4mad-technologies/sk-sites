// Regenerate from a released, plugin-free sk installation. No world connection.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile } from 'node:fs/promises';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = promisify(execFile);
const cwd = await mkdtemp(join(tmpdir(), 'sk-catalogue-'));
async function sk(...args) {
  const { stdout } = await run(process.env.SK_CLI || 'sk', ['--no-target', ...args], {
    cwd,
    maxBuffer: 8_000_000,
    env: { ...process.env, SPELLKAVE_HOME: cwd, SPELLKAVE_NO_UPDATE_CHECK: '1' },
  });
  return stdout;
}
const version = await sk('--version');
const cli = version.match(/@spellkave\/cli ([\d.]+)/)?.[1];
const bindings = version.match(/@spellkave\/bindings ([\d.]+)/)?.[1];
if (!cli || !bindings) throw new Error('Expected released CLI and bindings versions');
const entries = [];
for (const kind of ['table', 'view']) {
  const page = JSON.parse(await sk('--format', 'json', 'docs', 'client/reference/' + kind + 's', '--full'));
  let group;
  const start = entries.length;
  for (const line of page.text.split('\n')) {
    if (line.startsWith('## ')) group = line.slice(3);
    if (!line.startsWith('| [`')) continue;
    const id = line.match(/^\| \[`(\w+)`\]/)?.[1];
    const count = Number(line.match(/· (\d+) columns?/)?.[1]);
    if (!id || !group || !count) throw new Error('Unexpected index row ' + line);
    const scope =
      kind === 'table'
        ? 'Public table'
        : line.includes('computed per caller')
          ? 'Caller view'
          : line.includes('computed once for all callers')
            ? 'Shared view'
            : null;
    if (!scope) throw new Error('Unknown view scope ' + id);
    entries.push({ kind, id, group, scope, count });
  }
  if (entries.length - start !== Number(page.text.match(/The (\d+) public/)?.[1]))
    throw new Error('Incomplete ' + kind + ' inventory');
}
let cursor = 0;
const catalogue = [];
async function collect() {
  while (cursor < entries.length) {
    const index = cursor++;
    const { kind, id, count, ...row } = entries[index];
    const detail = JSON.parse(await sk('--format', 'json', 'explain', kind, id, '--source', 'files'));
    if (!detail.ok || detail.id !== id || detail.columns.length !== count)
      throw new Error('Column mismatch ' + id);
    catalogue[index] = { kind, id, ...row, summary: detail.summary, columns: detail.columns };
  }
}
await Promise.all(Array.from({ length: 4 }, collect));
await writeFile(
  new URL('../../apps/observatory/src/world/catalogue.json', import.meta.url),
  JSON.stringify({ cli, bindings, entries: catalogue }, null, 2) + '\n',
);
console.log('Indexed', catalogue.length, 'tables and views');
await rm(cwd, { recursive: true, force: true });
