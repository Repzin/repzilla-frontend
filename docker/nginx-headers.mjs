// Translate the existing build's security headers into Nginx directives.
// Run during the Docker build, after both apps have been built.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const output = new URL('./generated/', import.meta.url);
mkdirSync(output, { recursive: true });

function quote(value) {
  return '"' + value.replace(/[\\"$]/g, '\\$&') + '"';
}

for (const app of ['portal', 'console']) {
  const source = new URL(`../apps/${app}/dist/_headers`, import.meta.url);
  // Only the first block contains global security headers; caching is configured
  // in default.conf so it also applies to SPA fallback responses.
  const [global] = readFileSync(source, 'utf8').trim().split(/\r?\n\r?\n/);
  const headers = global.split(/\r?\n/).slice(1);
  const directives = headers.map((line) => {
    const match = /^\s+([A-Za-z0-9-]+): (.*)$/.exec(line);
    if (!match) throw new Error(`Invalid ${app} hosting header: ${line}`);
    return `add_header ${match[1]} ${quote(match[2])} always;`;
  });
  writeFileSync(new URL(`${app}.conf`, output), directives.join('\n') + '\n');
}
