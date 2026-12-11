// packages/ui/scripts/build-theme.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { renderThemeCss, renderTokensTs, THEME_CSS_PATH, TOKENS_TS_PATH } from './render-theme.mjs';

writeFileSync(THEME_CSS_PATH, renderThemeCss());
console.log(`wrote ${THEME_CSS_PATH}`);
mkdirSync(dirname(TOKENS_TS_PATH), { recursive: true });
writeFileSync(TOKENS_TS_PATH, renderTokensTs());
console.log(`wrote ${TOKENS_TS_PATH}`);
