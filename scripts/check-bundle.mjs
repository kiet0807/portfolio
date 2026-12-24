/**
 * Fails the build when the JavaScript a visitor must download before reading the page grows past
 * the budget, or when Three.js finds its way into it. The 3D scene loads afterwards, on its own.
 */
import { readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { fromRoot, kb } from './lib.mjs';

const BUDGET = 200 * 1024;

const html = await readFile(fromRoot('dist/index.html'), 'utf8');
const initial = [...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]);
if (initial.length === 0) throw new Error('No script found in dist/index.html.');

let total = 0;
const withThree = [];
console.log('JavaScript before the page can be read (gzip):');
for (const file of initial) {
  const code = await readFile(fromRoot('dist', file), 'utf8');
  const size = gzipSync(code, { level: 9 }).length;
  total += size;
  if (code.includes('WebGLRenderer')) withThree.push(file);
  console.log(`  ${file.padEnd(38)} ${kb(size)}`);
}

console.log('Loaded later:');
for (const name of (await readdir(fromRoot('dist/assets'))).filter((n) => n.endsWith('.js'))) {
  if (initial.includes(`assets/${name}`)) continue;
  console.log(`  ${name.padEnd(38)} ${kb(gzipSync(await readFile(fromRoot('dist/assets', name))).length)}`);
}

console.log(`Total ${kb(total)} of ${kb(BUDGET)}`);
if (withThree.length > 0) {
  console.error(`FAIL: Three.js is in the first load (${withThree.join(', ')}).`);
  process.exit(1);
}
if (total > BUDGET) {
  console.error('FAIL: over the first-load JavaScript budget.');
  process.exit(1);
}
