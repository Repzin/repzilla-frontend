// packages/ui/scripts/check-theme.mjs
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderThemeCss, renderTokensTs, THEME_CSS_PATH, TOKENS_TS_PATH } from './render-theme.mjs';

const normalizeEol = (s) => s.replace(/\r\n/g, '\n');

if (!existsSync(THEME_CSS_PATH)) {
  console.error('theme.css is stale: run npm run theme:build');
  process.exit(1);
}

const current = normalizeEol(readFileSync(THEME_CSS_PATH, 'utf8'));
const expected = normalizeEol(renderThemeCss());
if (current !== expected) {
  console.error('theme.css is stale: run npm run theme:build');
  process.exit(1);
}

if (
  !existsSync(TOKENS_TS_PATH) ||
  normalizeEol(readFileSync(TOKENS_TS_PATH, 'utf8')) !== normalizeEol(renderTokensTs())
) {
  console.error('tokens.gen.ts is stale: run npm run theme:build');
  process.exit(1);
}

const require = createRequire(import.meta.url);
const t = require('../theme/theme.cjs');

const get = (n, i) => {
  const c = t.colors.find((x) => x[0] === n);
  return c && c[i];
};

const lum = (h) => {
  h = h.replace('#', '');
  const a = [0, 2, 4]
    .map((k) => parseInt(h.substr(k, 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
};

const cr = (a, b) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const text = [
  ['ink', 'canvas'],
  ['ink', 'surface'],
  ['ink', 'surface-2'],
  ['ink', 'surface-3'],
  ['ink-2', 'surface'],
  ['muted', 'canvas'],
  ['muted', 'surface'],
  ['muted', 'surface-2'],
  ['on-accent', 'accent'],
  ['on-primary', 'primary'],
  ['on-primary-hover', 'primary-hover'],
  ['on-selected', 'selected'],
  ['link', 'surface'],
  ['link', 'canvas'],
  ['on-console', 'console'],
  ['success', 'success-soft'],
  ['warning', 'warning-soft'],
  ['danger', 'danger-soft'],
  ['info', 'info-soft'],
  ['muted', 'neutral-soft'],
  ['on-danger', 'danger'],
  ['hero-ink', 'hero-1'],
  ['hero-ink', 'hero-4'],
  ['on-hero-cta', 'hero-cta'],
  ['dock-on-ink', 'dock-on'],
  ['on-toast', 'toast'],
  ['picker-head-ink', 'picker-head'],
  ['tile-ink', 'tile-mint'],
  ['canvas', 'ink'],
  ['danger', 'surface'],
];

const ui = [
  ['line-strong', 'canvas'],
  ['line-strong', 'surface'],
  ['tile-mint-ink', 'tile-chip'],
  ['tile-lilac-ink', 'tile-chip'],
  ['tile-rose-ink', 'tile-chip'],
  ['tile-sky-ink', 'tile-chip'],
  ['tile-amber-ink', 'tile-chip'],
  ['accent-line', 'surface'],
  ['accent-line', 'surface-2'],
  ['hero-dot', 'hero-1'],
  ['hero-dot', 'hero-4'],
  ['data-1', 'surface'],
  ['data-2', 'surface'],
  ['data-3', 'surface'],
  ['data-4', 'surface'],
];

const bad = [];
for (const i of [1, 2]) {
  for (const [a, b] of text) {
    const r = cr(get(a, i), get(b, i));
    if (r < 4.5) bad.push((i === 1 ? 'N' : 'D') + ` text ${a}/${b} ${r.toFixed(2)}`);
  }
  for (const [a, b] of ui) {
    const r = cr(get(a, i), get(b, i));
    if (r < 3) bad.push((i === 1 ? 'N' : 'D') + ` ui ${a}/${b} ${r.toFixed(2)}`);
  }
}

if (bad.length) {
  console.error(`Theme contrast check failed:\n${bad.join('\n')}`);
  process.exit(1);
}

console.log('theme check passed (all contrast pairs pass)');
