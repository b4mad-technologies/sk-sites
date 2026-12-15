import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGit, trackedPages } from '@spellkave/docs-theme/build';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const repository = 'https://github.com/b4mad-technologies/sk-sites';
export const pagePath = (file) => file.split('/').map((part) => part.replace(/^\./, '')).join('/').replace(/(^|\/)README\.md$/, '$1index.md');
export const route = (file) => '/' + pagePath(file).replace(/\.md$/, '').replace(/(^|\/)index$/, '$1');
export const slug = (heading) => heading.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');

export const kindGroups = {
  overview: 'Start here', tutorial: 'Start here', guide: 'Guides', recipe: 'Guides', pattern: 'Guides', repair: 'Guides',
  concept: 'Concepts', reference: 'Reference', changelog: 'Reference', language: 'Language', behaviour: 'Behaviour',
  decision: 'Decisions', skill: 'Agent skills', record: 'Maintainers', content: 'Content', status: 'Status',
};
export function frontMatter(text) {
  const result = {};
  const block = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)?.[1];
  const scalar = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
  for (const line of (block ?? '').split('\n')) {
    const pair = /^(\w+):\s*(.*)$/.exec(line);
    if (!pair) continue;
    const list = /^\[(.*)\]$/.exec(pair[2]);
    result[pair[1]] = list ? list[1].split(',').map(scalar).filter(Boolean) : scalar(pair[2]);
  }
  return result;
}

export function inventory() {
  const config = JSON.parse(readFileSync(new URL('../../docs-groups.json', import.meta.url), 'utf8'));
  const files = trackedPages(root);
  for (const key of Object.keys(config.metadata)) if (!files.includes(key)) throw Error(`Metadata refers to missing page: ${key}`);
  const shallow = readGit(root, ['rev-parse', '--is-shallow-repository']).trim() === 'true';
  const targets = new Set();
  const pages = files.map((source) => {
    const matches = config.rules.filter(({ path }) => path.endsWith('/') ? source.startsWith(path) : path === source);
    if (matches.length !== 1 || !config.groups.includes(matches[0].group)) throw Error(`Expected one valid group for ${source}`);
    const text = readFileSync(new URL('../../' + source, import.meta.url), 'utf8');
    const meta = { ...config.metadata[source], ...frontMatter(text), group: matches[0].group };
    if (typeof meta.audience === 'string') meta.audience = [meta.audience];
    if ('updated' in meta) throw Error(`Source must not stamp updated: ${source}`);
    const complete = ['title', 'summary', 'kind', 'quality'].every((key) => typeof meta[key] === 'string' && meta[key])
      && Array.isArray(meta.audience) && meta.audience.length && Array.isArray(meta.tags) && meta.tags.length;
    if (!complete) meta.quality = 'undeclared';
    else {
      if (!['tested', 'origin', 'unverified', 'historical', 'planned'].includes(meta.quality)) throw Error(`Invalid quality: ${source}`);
      if (meta.audience.some((v) => !['player', 'author', 'developer', 'operator', 'maintainer', 'owner', 'agent'].includes(v))) throw Error(`Invalid audience: ${source}`);
      if (meta.tags.some((v) => !/^[a-z][a-z0-9-]*$/.test(v))) throw Error(`Invalid tags: ${source}`);
      const expected = meta.audience.length === 1 && meta.audience[0] === 'maintainer' ? 'Maintainers' : kindGroups[meta.kind];
      if (expected !== meta.group) throw Error(`Kind and group disagree: ${source}`);
    }
    const target = pagePath(source);
    if (target === 'status.md' || targets.has(target)) throw Error(`Duplicate or reserved route: ${source}`);
    targets.add(target);
    meta.updated = shallow ? null : readGit(root, ['log', '-1', '--format=%cs', '--', source]).trim() || null;
    return { source, text, target, meta };
  });
  const undeclared = pages.filter(({ meta }) => meta.quality === 'undeclared').length;
  if (undeclared > config.undeclaredMax) throw Error(`Undeclared pages: ${undeclared}; maximum ${config.undeclaredMax}`);
  return { config, pages, undeclared };
}

export function linkTarget(source, href, tracked) {
  if (!href || /^(?:[a-z][\w+.-]*:|\/|#)/i.test(href)) return;
  const split = /^([^?#]*)(.*)$/.exec(href);
  const path = posix.normalize(posix.join(posix.dirname(source), decodeURIComponent(split[1]))).replace(/\/$/, '');
  if (path === '..' || path.startsWith('../')) return;
  if (tracked.has(path)) return { path, suffix: split[2], page: path.endsWith('.md') };
  const prefix = path === '.' ? '' : path + '/';
  if ([...tracked].some((file) => file.startsWith(prefix))) return { path: path === '.' ? '' : path, suffix: split[2], directory: true };
}

// A dated level-two heading is both a post and its permalink on the page.
export function devlogFeed(markdown) {
  const page = 'https://sites.docs.spellkave.com/devlog';
  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const seen = new Set();
  let previous = '';
  const items = [...markdown.matchAll(/^## (.+)$/gm)].map(([, heading]) => {
    const [, day, title] = /^(\d{4}-\d{2}-\d{2}) (.+)$/.exec(heading) ?? [];
    const date = new Date(day + 'T00:00:00Z');
    const link = page + '#' + slug(heading);
    if (!title || !Number.isFinite(+date) || date.toISOString().slice(0, 10) !== day ||
        (previous && day > previous) || seen.has(link)) {
      throw Error('Expected unique devlog headings, newest first: ## YYYY-MM-DD Plain title');
    }
    previous = day;
    seen.add(link);
    return `<item><title>${escape(title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${date.toUTCString()}</pubDate></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Spellkave Devlog</title><link>${page}</link>
<description>Experiments in building Spellkave with AI agents</description>
${items.join('\n')}
</channel></rss>\n`;
}
