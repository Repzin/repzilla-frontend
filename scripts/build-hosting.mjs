// Usage: node scripts/build-hosting.mjs <portal|console>
// Runs after `vite build`: writes _headers, _redirects, robots.txt and moves source maps out of dist.
import { mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { HSTS, originOf, renderHeadersFile, securityHeaders } from './hosting.mjs';

const app = process.argv[2];
if (app !== 'portal' && app !== 'console') {
  console.error('usage: build-hosting.mjs <portal|console>');
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(root, 'apps', app);
const dist = join(appDir, 'dist');
const env = loadEnv('production', appDir, 'VITE_');
const ciPreview = process.env.CI_PREVIEW === '1';
const allowHttpApi = process.env.ALLOW_HTTP_API === '1';

function requireApiUrl(name, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    // Report missing and malformed values with the same actionable message.
  }
  const ok =
    url &&
    (url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        (allowHttpApi || (ciPreview && /^http:\/\/localhost(:\d+)?\/?$/.test(value)))));
  if (!ok) {
    console.error(
      `build-hosting: ${name} must be a valid https:// URL (ALLOW_HTTP_API=1 permits http:// URLs; CI_PREVIEW=1 permits http://localhost)`,
    );
    process.exit(1);
  }
}
const apiOrigin = process.env.VITE_API_ORIGIN ?? env.VITE_API_ORIGIN;
const workosHost = process.env.VITE_WORKOS_API_HOSTNAME ?? env.VITE_WORKOS_API_HOSTNAME;
requireApiUrl('VITE_API_ORIGIN', apiOrigin);
if (!/^[a-z0-9.-]+$/i.test(workosHost ?? '')) {
  console.error('build-hosting: VITE_WORKOS_API_HOSTNAME is required and must be a bare host name');
  process.exit(1);
}

const headers = { ...securityHeaders(app, { apiOrigin: originOf(apiOrigin), workosHost }) };
if (process.env.HOSTING_HSTS === '1') Object.assign(headers, HSTS);

writeFileSync(join(dist, '_headers'), renderHeadersFile(headers));
writeFileSync(join(dist, '_redirects'), '/*    /index.html   200\n');
writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}
const mapDir = join(appDir, 'dist-sourcemaps');
rmSync(mapDir, { recursive: true, force: true }); // never keep maps from an older build
let moved = 0;
for (const file of [...walk(dist)].filter((f) => f.endsWith('.map'))) {
  const target = join(mapDir, relative(dist, file));
  mkdirSync(dirname(target), { recursive: true });
  renameSync(file, target);
  moved++;
}
console.log(
  `build-hosting(${app}): wrote _headers, _redirects, robots.txt; moved ${moved} source maps`,
);
