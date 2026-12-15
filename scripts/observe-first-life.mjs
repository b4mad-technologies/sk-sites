import { readFileSync, writeFileSync } from 'node:fs';
import { observe } from './lib/observations.mjs';

try {
  const file = new URL('../observations/first-life.json', import.meta.url);
  const history = JSON.parse(readFileSync(file, 'utf8'));
  const inputs = readFileSync(0, 'utf8').trim().split(/\r?\n/).map(line => JSON.parse(line));
  const args = process.argv.slice(2);
  const append = args[0] === '--append';
  if (append) args.shift();
  if (args.length > 1) throw Error();
  const frames = observe(history, args[0] ?? new Date().toISOString().slice(0, 10), inputs);
  if (append) {
    const rows = frames.map(frame => '  ' + JSON.stringify(frame));
    writeFileSync(file, '[\n' + rows.join(',\n') + '\n]\n');
  }
  console.log(JSON.stringify(frames.at(-1)));
} catch {
  console.error('Observation refused. Check the date, read coverage, event order and energy.');
  process.exitCode = 1;
}
