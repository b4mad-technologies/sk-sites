import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frontMatter, linkTarget, pagePath, route } from './docs-site.mjs';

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
