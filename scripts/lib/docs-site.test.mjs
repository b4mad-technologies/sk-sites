import { test } from 'node:test';
import assert from 'node:assert/strict';
import { devlogFeed, frontMatter, linkTarget, pagePath, route } from './docs-site.mjs';
import { observe, validateHistory } from './observations.mjs';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

test('hidden directories and README routes remain addressable', () => {
  assert.equal(pagePath('apps/account/.impeccable/surfaces/page.md'), 'apps/account/impeccable/surfaces/page.md');
  assert.equal(route('README.md'), '/');
  assert.equal(route('packages/ui/README.md'), '/packages/ui/');
});
test('front matter accepts flat lists without consuming nested design tokens', () => {
  assert.deepEqual(frontMatter('---\ntitle: "Example"\naudience: [developer, agent]\ncolors:\n  primary: red\n---\n# Page'),
    { title: 'Example', audience: ['developer', 'agent'], colors: '' });
});
test('repository links distinguish pages, files, directories and escaping paths', () => {
  const tracked = new Set(['README.md', 'docs/page.md', 'src/main.ts']);
  assert.deepEqual(linkTarget('docs/page.md', '../README.md#build', tracked), { path: 'README.md', suffix: '#build', page: true });
  assert.deepEqual(linkTarget('docs/page.md', '../src/main.ts', tracked), { path: 'src/main.ts', suffix: '', page: false });
  assert.deepEqual(linkTarget('README.md', 'src/', tracked), { path: 'src', suffix: '', directory: true });
  for (const url of ['../../outside.md', 'missing.md', 'https://example.test', '#local']) assert.equal(linkTarget('README.md', url, tracked), undefined);
});

test('devlog posts share the page anchors and use UTC publication dates', () => {
  const xml = devlogFeed('## 2026-12-15 Food & energy?\n\nBody\n\n## 2026-12-14 A pool');
  assert.match(xml, /Food &amp; energy\?/);
  assert.match(xml, /devlog#2026-12-15-food--energy<\/link>/);
  assert.match(xml, /15 Dec 2026 00:00:00 GMT/);
  assert.equal(xml.match(/<item>/g).length, 2);
  assert.throws(() => devlogFeed('## 2026-02-30 Missing day'));
  assert.throws(() => devlogFeed('## 2026-12-14 Old\n## 2026-12-15 New'));
  assert.throws(() => devlogFeed('## 2026-12-15 One\n## 2026-12-15 One!'));
});

const history = JSON.parse(readFileSync(new URL('../../observations/first-life.json', import.meta.url), 'utf8'));
const day = '2026-12-15';
const inventory = (kind, ids) => ({
  ok: true, details: { kind, source: 'workspace+live', items: ids.map(id => ({ id, name: 'discard' })),
    read_coverage: { readable_kinds: [kind], unavailable_kinds: [], row_counts: { [kind]: ids.length } } },
});
const energy = value_int => ({ ok: true, details: { items: [{ state_id: 'first_cell/energy', value_int }] } });
const pool = () => inventory('place_nodes', ['first_cell/pool_graph/pool']);
const cell = () => inventory('actors', ['first_cell/cell']);
const meal = ok => [
  { ok: true, details: { view: { selfTargetRef: 'entity:41', selfSummary: {
    actor_id: '7', place_node_id: 'first_cell/pool_graph/pool' } } } },
  { ok, details: { receipt: { status: 'dispatched', outcome: ok ? 'accepted' : 'rejected',
    manipulate: { actor_id: '7', target_id: 'entity:41', action_id: 'first_cell/feed',
      status: ok ? 'success' : 'rejected', failure_kind: ok ? undefined : 'predicate_rejected' } } } },
  energy(1),
];

test('the initial replay can be derived from covered reads and distinct actor and target IDs', () => {
  let frames = observe([], day, [inventory('place_nodes', []), inventory('actors', [])]);
  frames = observe(frames, day, [pool(), cell(), energy(0)]);
  frames = observe(frames, day, meal(true));
  frames = observe(frames, day, meal(false));
  frames = observe(frames, day, [pool(), cell(), energy(1)]);
  assert.deepEqual(frames, history.slice(0, 5));
  assert.equal(validateHistory(history), history);
  const expanded = inventory('actors', ['first_cell/cell', 'second']);
  assert.equal(observe(frames, day, [pool(), expanded, energy(1)]).at(-1).actors, 2);
});

test('missing coverage, different targets and unrelated refusals never become observations', () => {
  const missing = inventory('actors', []);
  delete missing.details.read_coverage.row_counts.actors;
  assert.throws(() => observe([], day, [inventory('place_nodes', []), missing]));
  const partial = cell();
  partial.details.read_coverage.unavailable_kinds.push('actors');
  assert.throws(() => observe(history, day, [pool(), partial, energy(1)]));
  const other = meal(true);
  other[1].details.receipt.manipulate.target_id = 'entity:7';
  assert.throws(() => observe(history.slice(0, 2), day, other));
  const refusal = meal(false);
  refusal[1].details.receipt.manipulate.failure_kind = 'connection_error';
  assert.throws(() => observe(history, day, refusal));
  assert.throws(() => observe(history, day, meal(true)));
  assert.throws(() => observe(history, day, [pool(), cell(), energy(2)]));
});

test('the public history rejects extra fields, invalid dates and impossible state changes', () => {
  for (const change of [{ url: 'discard' }, { date: '2026-02-31' }, { energy: 1 }, { event: 'other' }]) {
    assert.throws(() => validateHistory([{ ...history[0], ...change }]));
  }
  assert.throws(() => validateHistory([history[0], history[2]]));
  assert.throws(() => validateHistory([...history, { ...history[4], date: '2020-01-01' }]));
});

test('preview and malformed input never echo raw data', () => {
  const run = input => spawnSync(process.execPath, ['scripts/observe-first-life.mjs', history.at(-1).date],
    { input, encoding: 'utf8' });
  const result = run([pool(), cell(), energy(1)].map(x => JSON.stringify(x)).join('\n'));
  assert.equal(result.status, 0);
  assert.deepEqual(Object.keys(JSON.parse(result.stdout)), ['date', 'event', 'actors', 'places', 'energy']);
  assert.doesNotMatch(result.stdout + result.stderr, /discard/);
  const bad = run('discard invalid data');
  assert.equal(bad.status, 1);
  assert.doesNotMatch(bad.stdout + bad.stderr, /discard/);
});
