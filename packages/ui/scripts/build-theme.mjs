// packages/ui/scripts/build-theme.mjs
import { writeFileSync } from 'node:fs';
import { renderThemeCss, THEME_CSS_PATH } from './render-theme.mjs';

writeFileSync(THEME_CSS_PATH, renderThemeCss());
console.log(`wrote ${THEME_CSS_PATH}`);
