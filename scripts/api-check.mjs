// scripts/api-check.mjs: fails CI if the OpenAPI spec checksum or schema.d.ts is stale.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generate, SCHEMA_DTS_PATH, SPEC_PATH } from './api-gen.mjs';

const META_PATH = resolve(process.cwd(), 'packages/api/spec/schema.meta.json');
const normalizeEol = (s) => s.replace(/\r\n/g, '\n');

if (!existsSync(SPEC_PATH) || !existsSync(META_PATH)) {
  console.error('OpenAPI spec or schema.meta.json missing: run npm run api:sync');
  process.exit(1);
}

const specBytes = readFileSync(SPEC_PATH);
const actualSha = createHash('sha256').update(specBytes).digest('hex');
const meta = JSON.parse(readFileSync(META_PATH, 'utf8'));

if (meta.sha256 !== actualSha) {
  console.error('spec changed without api:sync — run npm run api:sync');
  process.exit(1);
}

let expectedSchema;
try {
  ({ schema: expectedSchema } = await generate(SPEC_PATH));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}

if (!existsSync(SCHEMA_DTS_PATH)) {
  console.error('schema.d.ts missing — run npm run api:gen');
  process.exit(1);
}

const actualSchema = normalizeEol(readFileSync(SCHEMA_DTS_PATH, 'utf8'));
if (actualSchema !== normalizeEol(expectedSchema)) {
  console.error('schema.d.ts is stale — run npm run api:gen');
  process.exit(1);
}

console.log('API contract and generated types check passed.');
