#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// Keep the upstream generator responsible for evidence and add the site's
// metadata at the package command boundary.
const result = spawnSync('pnpm', ['exec', 'behaviour-docs', 'guide', ...process.argv.slice(2)], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);
for (const [file, title, summary] of [
  ['guide.md', 'skgen behaviour guide', 'Generated command behaviour verified by offline scenarios.'],
  ['scenarios.md', 'skgen scenarios and evidence', 'Generated transcripts from the design generation behaviour suite.'],
]) {
  const path = `docs/${file}`;
  const body = readFileSync(path, 'utf8').replace(/^---\n[\s\S]*?\n---\n\s*/, '');
  const data = { title, summary, kind: 'behaviour', audience: ['developer', 'agent'], quality: 'origin', tags: ['behaviour'] };
  writeFileSync(path, '---\n' + Object.entries(data).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n') + '\n---\n\n' + body);
}
