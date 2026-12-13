// Fails when a production build contains dev-only code, source maps or is missing hosting files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ciPreview = process.env.CI_PREVIEW === '1';
const apps = ['portal', 'console'];
const TEXT = /\.(js|mjs|css|html|json|txt)$/;
const failures = [];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

/** [rule, test(content, file) => boolean] for every text file. */
const contentRules = [
  [
    'a sourceMappingURL comment (source maps must not ship)',
    (c) => /\/\/# sourceMappingURL=/.test(c),
  ],
  [
    'dev-only screen (__playground / ApiProbe / ThemeProbe)',
    (c) => /__playground|ApiProbe|ThemeProbe/.test(c),
  ],
  [
    'mock service worker (msw is dev-only)',
    (c, f) => /mockServiceWorker|\bmsw\b/.test(c) && !f.endsWith('.css'),
  ],
  ['AuthKit devMode enabled (must be off in production)', (c) => /devMode:\s*(!0|true)/.test(c)],
  ['a localhost URL leaked into the build', (c) => !ciPreview && /localhost:\d+/.test(c)],
];

for (const app of apps) {
  const dist = join(root, 'apps', app, 'dist');
  if (!existsSync(dist)) {
    failures.push(`${app}: dist/ is missing, run the build first`);
    continue;
  }
  const files = [...walk(dist)];
  for (const f of files) {
    const rel = `${app}/${relative(dist, f).replaceAll('\\', '/')}`;
    if (f.endsWith('.map')) failures.push(`${rel}: source map file in dist`);
    if (/mockServiceWorker/.test(f)) failures.push(`${rel}: mock service worker file in dist`);
    if (!TEXT.test(f)) continue;
    const content = readFileSync(f, 'utf8');
    for (const [rule, test] of contentRules) if (test(content, f)) failures.push(`${rel}: ${rule}`);
    if (app === 'portal' && /support-mode|SupportBar/.test(content))
      failures.push(`${rel}: console support-mode code in the portal bundle`);
  }
  for (const name of ['_headers', '_redirects', 'robots.txt'])
    if (!existsSync(join(dist, name)))
      failures.push(`${app}: ${name} is missing (build-hosting did not run)`);
  const headersPath = join(dist, '_headers');
  if (existsSync(headersPath)) {
    const text = readFileSync(headersPath, 'utf8');
    const csp = /Content-Security-Policy: (.*)/.exec(text)?.[1] ?? '';
    const script = csp.split('; ').find((d) => d.startsWith('script-src ')) ?? '';
    if (!csp) failures.push(`${app}: _headers has no Content-Security-Policy`);
    if (/unsafe-/.test(script) || /unsafe-eval/.test(csp))
      failures.push(`${app}: CSP allows unsafe script execution`);
    if (!ciPreview && !/connect-src [^;]*https:\/\//.test(csp))
      failures.push(`${app}: CSP connect-src has no https origin`);
    for (const h of ['X-Frame-Options: DENY', 'X-Content-Type-Options: nosniff'])
      if (!text.includes(h)) failures.push(`${app}: _headers is missing ${h}`);
    if (process.env.HOSTING_HSTS === '1' && !text.includes('Strict-Transport-Security'))
      failures.push(`${app}: HOSTING_HSTS=1 but _headers has no HSTS`);
  }
  const js = files.filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8'));
  if (!js.some((c) => c.includes('react.memo_cache_sentinel') || /memo_cache_sentinel/.test(c)))
    failures.push(
      `${app}: React Compiler marker (memo_cache_sentinel) not found, the compiler did not run`,
    );
}

if (failures.length > 0) {
  console.error('check-dist failed:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log('check-dist: ok');
