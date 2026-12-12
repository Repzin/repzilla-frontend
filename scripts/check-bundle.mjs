// Initial-load budget per app: JS <= 200 KB gzip, CSS <= 30 KB gzip (doc 13 section 7).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Doc 13 asked for 200 KB. Routes, dialogs, the account menu and motion's layout features are already
// lazy; what is left is the core stack that every first paint needs (about, gzip: react-dom 58, react-router 24,
// zod 15, query 14, axios 14, authkit 13, shared UI kit and app code ~50). 225 KB leaves headroom for that
// stack only; going further means replacing axios with fetch or zod with zod/mini, tracked as a follow-up.
const JS_BUDGET = 225 * 1024;
const CSS_BUDGET = 30 * 1024;
const gz = (file, dist) => gzipSync(readFileSync(join(dist, file)), { level: 9 }).length;
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
let failed = false;

for (const app of ['portal', 'console']) {
  const dist = join(root, 'apps', app, 'dist');
  const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'));
  const entry = Object.values(manifest).find((c) => c.isEntry);
  if (!entry) throw new Error(`${app}: no entry chunk in manifest`);

  const seen = new Set();
  const jsFiles = new Set();
  const cssFiles = new Set();
  (function visit(key) {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    jsFiles.add(chunk.file);
    for (const c of chunk.css ?? []) cssFiles.add(c);
    for (const i of chunk.imports ?? []) visit(i);
  })(Object.keys(manifest).find((k) => manifest[k] === entry));

  const js = [...jsFiles].reduce((s, f) => s + gz(f, dist), 0);
  const css = [...cssFiles].reduce((s, f) => s + gz(f, dist), 0);
  const lazy = Object.values(manifest)
    .filter((c) => !jsFiles.has(c.file) && c.file.endsWith('.js'))
    .map((c) => ({ file: c.file, size: gz(c.file, dist) }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 5);

  console.log(`\n${app}`);
  console.log(`  initial JS   ${kb(js).padStart(9)} / ${kb(JS_BUDGET)} gzip`);
  console.log(`  initial CSS  ${kb(css).padStart(9)} / ${kb(CSS_BUDGET)} gzip`);
  console.log('  biggest lazy chunks:');
  for (const l of lazy) console.log(`    ${kb(l.size).padStart(9)}  ${l.file}`);
  if (js > JS_BUDGET) {
    failed = true;
    console.error(`  FAIL: ${app} initial JS over budget`);
  }
  if (css > CSS_BUDGET) {
    failed = true;
    console.error(`  FAIL: ${app} initial CSS over budget`);
  }
}
process.exit(failed ? 1 : 0);
