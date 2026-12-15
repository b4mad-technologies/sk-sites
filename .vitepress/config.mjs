import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildInfo, createCorpus, docsConfig, readGit, writeCorpus } from '@spellkave/docs-theme/build';
import { devlogFeed, inventory, linkTarget, repository, root, route, slug } from '../scripts/lib/docs-site.mjs';
import { validateHistory } from '../scripts/lib/observations.mjs';

validateHistory(JSON.parse(readFileSync(join(root, 'observations/first-life.json'), 'utf8')));
const { config, pages } = inventory();
const build = buildInfo(root);
const srcDir = join(root, '.vitepress/src');
rmSync(srcDir, { recursive: true, force: true });
const sourceByTarget = new Map();
for (const page of pages) {
  sourceByTarget.set(page.target, page.source);
  mkdirSync(dirname(join(srcDir, page.target)), { recursive: true });
  // Declared metadata is added only to the rendering copy, never to the raw file.
  const front = Object.entries(page.meta).filter(([key]) => !['updated', 'group'].includes(key))
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n');
  const body = page.text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  writeFileSync(join(srcDir, page.target), `---\n${front}\n---\n${page.meta.quality === 'undeclared' ? '\n> Quality: undeclared. This page has incomplete documentation metadata.\n\n' : ''}${body}`);
}
writeFileSync(join(srcDir, 'status.md'), '# Documentation status\n\n<DocsStatus />\n');
const corpus = createCorpus({ root, site: 'sites', repository, build, route,
  metadata: Object.fromEntries(pages.map(({ source, meta }) => [source, meta])) });
const tracked = new Set(readGit(root, ['ls-files', '-z']).split('\0').filter(Boolean));
const sidebar = config.groups.flatMap((group) => {
  const members = pages.filter(({ meta }) => meta.group === group);
  const items = members.map(({ source, meta }) => ({ text: meta.title ?? source, link: route(source) }));
  if (group === 'Status') items.push({ text: 'Documentation status', link: '/status' });
  return items.length ? [{ text: group, collapsed: group !== 'Start here', items }] : [];
});
const units = {};
for (const file of tracked) {
  if (!/^(?:apps|packages)\/[^/]+\/package\.json$/.test(file)) continue;
  const pkg = JSON.parse(readFileSync(join(root, file), 'utf8'));
  units[pkg.name] = pkg.version ?? 'Not available: no package version';
}
const tag = readGit(root, ['describe', '--tags', '--abbrev=0']).trim();
const release = tag ? {
  Tag: tag,
  Date: readGit(root, ['log', '-1', '--format=%cs', tag]).trim(),
  'Commits on main since tag': readGit(root, ['rev-list', '--count', `${tag}..origin/main`]).trim() || 'Not available: main ref missing',
} : 'Not available: no reachable release tag.';
const checksFile = join(root, '.vitepress/checks.json');
const shared = docsConfig({ root, site: 'sites', name: 'Sites', isPublic: true, repository, build, sidebar,
  status: { corpus, release, units,
    branch: process.env.WORKERS_CI_BRANCH || process.env.GITHUB_HEAD_REF || readGit(root, ['branch', '--show-current']).trim(),
    tests: 'Not available: application test totals are not collected by the documentation build; CI runs their suites separately.',
    checks: existsSync(checksFile) ? JSON.parse(readFileSync(checksFile, 'utf8')) : 'Not available: run pnpm docs:build.' } });

export default {
  ...shared,
  head: [...(shared.head ?? []), ['link', { rel: 'alternate', type: 'application/rss+xml', title: 'Spellkave Devlog', href: '/devlog.xml' }]],
  srcDir, outDir: join(root, '.vitepress/dist'), cacheDir: join(root, '.vitepress/cache'),
  themeConfig: { ...shared.themeConfig, nav: [{ text: 'Start here', link: '/' }, { text: 'Devlog', link: '/devlog' }, { text: 'Observatory', link: '/observatory' }, ...shared.themeConfig.nav], search: { provider: 'local' } },
  markdown: { anchor: { slugify: slug }, config(md) {
    md.core.ruler.push('source-links', (state) => {
      const from = sourceByTarget.get(state.env.relativePath);
      if (!from) return;
      for (const block of state.tokens) for (const token of block.children ?? []) {
        const attr = token.type === 'image' ? 'src' : token.type === 'link_open' ? 'href' : null;
        if (!attr) continue;
        const target = linkTarget(from, token.attrGet(attr), tracked);
        if (!target) continue;
        const url = target.page ? route(target.path)
          : `${repository}/${token.type === 'image' ? 'raw' : target.directory ? 'tree' : 'blob'}/${build.revision}/${encodeURI(target.path)}`;
        token.attrSet(attr, url + target.suffix);
      }
    });
    // These pages also serve plain Markdown readers; placeholders are text.
    const htmlTags = new Set('a b br code details div em hr i img kbd li ol p pre span strong sub summary sup table tbody td th thead tr ul'.split(' '));
    for (const type of ['html_inline', 'html_block']) md.renderer.rules[type] = (tokens, index, options, env) => {
      const content = tokens[index].content;
      if (env.relativePath === 'observatory.md' && content.trim() === '<EvolutionObservatory />') return content;
      if (env.relativePath === 'status.md') return content;
      return content.replace(/<!--[\s\S]*?-->|<\/?([a-z][\w-]*)(?=[\s>/])/gi,
        (match, tag) => !tag || htmlTags.has(tag.toLowerCase()) ? match : '&lt;' + match.slice(1));
    };
    const inline = md.renderer.rules.code_inline;
    md.renderer.rules.code_inline = (tokens, index, ...args) => {
      tokens[index].attrSet('v-pre', '');
      return inline(tokens, index, ...args);
    };
  } },
  buildEnd({ outDir }) {
    writeCorpus({ root, outDir, corpus });
    const page = pages.find(({ source }) => source === 'devlog.md');
    writeFileSync(join(outDir, 'devlog.xml'), devlogFeed(page.text));
  },
};
