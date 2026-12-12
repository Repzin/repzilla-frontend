// scripts/check-boundaries.mjs: fails CI when code crosses a boundary from doc 13 §2.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const EXT = /\.(ts|tsx|mts|js|jsx|mjs)$/;
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.vite']);
const DEPS = {
  lib: [],
  api: ['lib'],
  ui: ['lib'],
  auth: ['api', 'lib'],
  'test-utils': ['api', 'auth', 'ui', 'lib'],
  'business-admin': ['api', 'auth', 'ui', 'lib'],
};
const APPS = ['portal', 'console'];
const IMPORT_RE =
  /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g;

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (EXT.test(name)) files.push(p);
  }
};
['apps', 'packages'].forEach((d) => walk(join(ROOT, d)));

const rel = (p) => relative(ROOT, p).split(sep).join('/');
const featureOf = (path) => path.match(/^apps\/[^/]+\/src\/features\/([^/]+)/)?.[1] ?? null;
const resolveRelative = (file, spec) => {
  const parts = file.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  return parts.join('/');
};

const errors = [];
for (const abs of files) {
  const file = rel(abs);
  const src = readFileSync(abs, 'utf8');
  const isTest = /\.test\.[jt]sx?$/.test(file) || file.startsWith('packages/test-utils/');
  const app = file.match(/^apps\/([^/]+)\//)?.[1];
  const pkg = file.match(/^packages\/([^/]+)\//)?.[1];
  const feature = featureOf(file);
  const fail = (msg) => errors.push(`${file}: ${msg}`);

  for (const m of src.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2] ?? m[3];
    const target = spec.startsWith('.') ? resolveRelative(file, spec) : spec;

    // Screens must stay out of the initial bundle: import them with import() or from a lazily loaded *-route file.
    if (m[1] === '@repzin/business-admin/screens' && !isTest && !/-route\.tsx$/.test(file))
      fail("static import of '@repzin/business-admin/screens'; use import() so it stays lazy");

    if (app) {
      for (const other of APPS.filter((a) => a !== app)) {
        if (
          spec.startsWith(`@${other}/`) ||
          spec === `@repzin/${other}` ||
          target.startsWith(`apps/${other}/`)
        ) {
          fail(`the ${app} app imports ${other} code ("${spec}")`);
        }
      }
      const targetFeature = spec.startsWith(`@${app}/features/`)
        ? spec.split('/')[2]
        : featureOf(target);
      if (feature && targetFeature && targetFeature !== feature) {
        fail(
          `feature "${feature}" imports feature "${targetFeature}" ("${spec}"); move shared code to shared/ or a package`,
        );
      }
    }
    if (pkg) {
      if (
        APPS.some((a) => spec.startsWith(`@${a}/`) || spec === `@repzin/${a}`) ||
        target.startsWith('apps/')
      ) {
        fail(`a package must not import app code ("${spec}")`);
      }
      const dep = spec.match(/^@repzin\/([^/]+)/)?.[1];
      if (
        dep &&
        dep !== pkg &&
        !(DEPS[pkg] ?? []).includes(dep) &&
        !(isTest && dep === 'test-utils')
      )
        fail(`@repzin/${pkg} must not depend on @repzin/${dep}`);
    }
    if ((spec === 'axios' || spec.startsWith('axios/')) && file !== 'packages/api/src/client.ts') {
      fail('only packages/api/src/client.ts may import axios');
    }
    if (
      (spec === 'zustand' || spec.startsWith('zustand/')) &&
      !file.startsWith('packages/lib/src/store/')
    ) {
      fail('create stores with the @repzin/lib store helpers, not zustand directly');
    }
  }

  if (
    // `import.meta.env.DEV` alone is allowed: it is the build-time guard that drops dev-only code.
    /import\.meta\.env(?!\.DEV\b)/.test(src) &&
    !/^apps\/[^/]+\/src\/env\.ts$/.test(file) &&
    !isTest &&
    !file.endsWith('.d.ts')
  ) {
    fail('read env only in apps/<app>/src/env.ts');
  }
  if (/dangerouslySetInnerHTML/.test(src)) fail('dangerouslySetInnerHTML is forbidden');
  if (/\buse[A-Z]\w*Store\(\s*\)/.test(src))
    fail('read stores with a selector: useXStore((s) => s.value)');
  if (/queryKey:\s*\[/.test(src) && file !== 'packages/api/src/query-keys.ts' && !isTest) {
    fail('define query keys only in packages/api/src/query-keys.ts and use qk.*');
  }
}

if (errors.length) {
  console.error(
    `Boundary check failed (${errors.length}):\n${errors.map((e) => `  - ${e}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(`Boundary check passed (${files.length} files).`);
