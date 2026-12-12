// scripts/api-gen.mjs: validates contract guards and generates packages/api/src/schema.d.ts.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

export const SPEC_PATH = resolve(process.cwd(), 'packages/api/spec/repzin-v1.json');
export const SCHEMA_DTS_PATH = resolve(process.cwd(), 'packages/api/src/schema.d.ts');

const HEADER =
  '// GENERATED from packages/api/spec/repzin-v1.json by scripts/api-gen.mjs. Do not edit.\n\n';
const PROBLEM_DETAILS_REF = '#/components/schemas/ProblemDetails';
const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace'];

function hasNumericStringUnion(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node.type)) {
    const hasStr = node.type.includes('string');
    const hasNum = node.type.includes('integer') || node.type.includes('number');
    if (hasStr && hasNum) return true;
  }
  for (const branchKey of ['anyOf', 'oneOf']) {
    const branches = node[branchKey];
    if (Array.isArray(branches)) {
      const types = new Set(branches.flatMap((b) => (Array.isArray(b?.type) ? b.type : [b?.type])));
      if (types.has('string') && (types.has('integer') || types.has('number'))) return true;
    }
  }
  return false;
}

function checkSchemaNode(schemaName, propPath, node) {
  if (!node || typeof node !== 'object') return;
  if (hasNumericStringUnion(node)) {
    throw new Error(
      `${schemaName}.${propPath} is typed integer|string again (B-23). Ask the backend team before syncing.`,
    );
  }
  if (node.properties && typeof node.properties === 'object') {
    for (const [prop, child] of Object.entries(node.properties)) {
      checkSchemaNode(schemaName, propPath ? `${propPath}.${prop}` : prop, child);
    }
  }
  if (node.items) {
    checkSchemaNode(schemaName, `${propPath}[]`, node.items);
  }
  if (node.additionalProperties && typeof node.additionalProperties === 'object') {
    checkSchemaNode(schemaName, `${propPath}.*`, node.additionalProperties);
  }
  for (const key of ['allOf', 'anyOf', 'oneOf']) {
    if (Array.isArray(node[key])) {
      node[key].forEach((child, idx) => checkSchemaNode(schemaName, `${propPath}[${idx}]`, child));
    }
  }
}

function validateContract(spec) {
  const schemas = spec?.components?.schemas ?? {};
  for (const [schemaName, schemaObj] of Object.entries(schemas)) {
    checkSchemaNode(schemaName, '', schemaObj);
  }

  const problem = schemas.ProblemDetails;
  if (!problem || typeof problem !== 'object') {
    throw new Error('components.schemas.ProblemDetails is missing (B-22).');
  }
  const required = Array.isArray(problem.required) ? problem.required : [];
  if (!required.includes('code') || !required.includes('traceId')) {
    throw new Error(
      'ProblemDetails must declare both "code" and "traceId" as required properties (B-22).',
    );
  }

  const paths = spec?.paths ?? {};
  for (const [pathName, pathItem] of Object.entries(paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    const pathParams = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];
    for (const param of pathParams) {
      if ((param?.in === 'query' || param?.in === 'path') && hasNumericStringUnion(param.schema)) {
        throw new Error(
          `${pathName}.${param.name} is typed integer|string again (B-23). Ask the backend team before syncing.`,
        );
      }
    }

    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op || typeof op !== 'object') continue;

      const opParams = Array.isArray(op.parameters) ? op.parameters : [];
      for (const param of opParams) {
        if (
          (param?.in === 'query' || param?.in === 'path') &&
          hasNumericStringUnion(param.schema)
        ) {
          throw new Error(
            `${method.toUpperCase()} ${pathName}.${param.name} is typed integer|string again (B-23). Ask the backend team before syncing.`,
          );
        }
      }

      const responses = op.responses ?? {};
      for (const [statusCode, response] of Object.entries(responses)) {
        if (!/^[45]\d\d$/.test(statusCode)) continue;
        const content = response?.content ?? {};
        const problemMedia = content['application/problem+json'];
        const ref = problemMedia?.schema?.$ref;
        if (ref !== PROBLEM_DETAILS_REF) {
          throw new Error(
            `${method.toUpperCase()} ${pathName} ${statusCode} response does not reference ${PROBLEM_DETAILS_REF} (B-22).`,
          );
        }
      }
    }
  }
}

export async function generate(specPath = SPEC_PATH) {
  const raw = readFileSync(specPath, 'utf8');
  const spec = JSON.parse(raw);
  validateContract(spec);
  const ast = await openapiTS(spec);
  const generated = `${HEADER}${astToString(ast)}`.replace(/\r\n/g, '\n');
  return { schema: generated };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const { schema } = await generate();
  writeFileSync(SCHEMA_DTS_PATH, schema);
  console.log(`Generated ${SCHEMA_DTS_PATH}`);
}
