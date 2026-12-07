// scripts/api-sync.mjs: copies ../Repzilla/openapi/repzin-v1.json into packages/api/spec/.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const ROOT = process.cwd();
const BACKEND_DIR = resolve(ROOT, process.env.REPZIN_BACKEND_DIR || '../Repzilla');
const SOURCE_SPEC = resolve(BACKEND_DIR, 'openapi/repzin-v1.json');
const DEST_SPEC = resolve(ROOT, 'packages/api/spec/repzin-v1.json');
const DEST_META = resolve(ROOT, 'packages/api/spec/schema.meta.json');

if (!existsSync(SOURCE_SPEC)) {
  console.error(`Backend OpenAPI spec not found at: ${SOURCE_SPEC}`);
  process.exit(1);
}

mkdirSync(dirname(DEST_SPEC), { recursive: true });
copyFileSync(SOURCE_SPEC, DEST_SPEC);

const bytes = readFileSync(DEST_SPEC);
const sha256 = createHash('sha256').update(bytes).digest('hex');
const parsed = JSON.parse(bytes.toString('utf8'));
const infoVersion = parsed?.info?.version ?? 'unknown';

const backendCommit = execFileSync('git', ['-C', BACKEND_DIR, 'rev-parse', 'HEAD'], {
  encoding: 'utf8',
}).trim();

const dirtyOutput = execFileSync(
  'git',
  ['-C', BACKEND_DIR, 'status', '--porcelain', '--', 'openapi/repzin-v1.json'],
  { encoding: 'utf8' },
).trim();
const backendDirty = dirtyOutput.length > 0;

if (backendDirty) {
  console.warn('Warning: synced from an uncommitted backend spec');
}

const meta = {
  spec: 'spec/repzin-v1.json',
  infoVersion,
  sha256,
  backendCommit,
  backendDirty,
  syncedAt: new Date().toISOString(),
};

writeFileSync(DEST_META, `${JSON.stringify(meta, null, 2)}\n`);
console.log(`Synced OpenAPI spec (${infoVersion}, sha256=${sha256.slice(0, 12)}...)`);
