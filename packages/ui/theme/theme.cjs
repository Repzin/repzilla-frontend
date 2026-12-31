// Theme data. Copied from design/ui-v1/theme4.cjs on 2026-12-07. Edit here, then run npm run theme:build.
// Repzin theme v4: three tiers. ref (raw) -> sys (meaning, remapped per theme) -> comp (one component's slots).
// Night = graphite + teal->lime data (default). Day = crisp white dashboard + lime with violet/coral data.
// Components read ONLY comp tokens. Themes set sys tokens, and override comp tokens only where a component
// should behave differently per theme (e.g. card shadow, tab indicator).

// ---------- sys: [name, night, day, usage] ----------
const colors = [
  ['canvas', '#0e0f0d', '#f4f5f2', 'App background.'],
  ['surface', '#181916', '#ffffff', 'Cards, sheets, inputs, tables.'],
  [
    'surface-2',
    '#20221e',
    '#f1f2ee',
    'Recessed areas inside cards: tracks, tonal buttons, mini tiles.',
  ],
  ['surface-3', '#2a2c27', '#e7e9e3', 'Hover/pressed for surface-2, skeletons.'],
  ['ink', '#f1f2ee', '#15180f', 'Primary text and icons.'],
  ['ink-2', '#c4c7bf', '#3b4232', 'Secondary text that carries meaning.'],
  [
    'muted',
    '#8e9288',
    '#62695a',
    'Helper text, captions, the grey half of two-tone headlines. ≥4.5:1 on canvas and surface.',
  ],
  ['faint', '#4a4d46', '#a3a99a', 'Decoration only: chevrons, disabled glyphs.'],
  ['line', '#373a34', '#d5d9cf', 'Hairline card outlines and inset list separators.'],
  [
    'line-strong',
    '#62665c',
    '#868d7c',
    'Input and outlined-button borders (≥3:1 on canvas and surface).',
  ],
  [
    'accent',
    '#b4f522',
    '#b4f522',
    'Repzin neon lime from the logo. Fills only; never lime text on a light ground.',
  ],
  ['on-accent', '#0c1300', '#0c1300', 'Text and icons on accent.'],
  [
    'accent-line',
    '#b4f522',
    '#5e8f00',
    'Lime outline for an inviting action. Day uses a deeper lime so the edge stays ≥3:1 on white.',
  ],
  ['accent-soft', '#1f2a0b', '#eef9d6', 'Selected row, text selection.'],
  ['primary', '#b4f522', '#15180f', 'Primary button. Night: lime. Day: near-black.'],
  ['on-primary', '#0c1300', '#ffffff', 'Label on primary.'],
  [
    'primary-hover',
    '#c9ff52',
    '#b4f522',
    'Primary hover. Day turns lime so the change is obvious.',
  ],
  ['on-primary-hover', '#0c1300', '#0c1300', 'Label on primary hover.'],
  [
    'selected',
    '#2c2f28',
    '#15180f',
    'Selected nav item and segment. Night: raised graphite. Day: near-black.',
  ],
  ['on-selected', '#f1f2ee', '#ffffff', 'Text on selected.'],
  ['link', '#c3f25a', '#3f6a00', 'Text links and ghost buttons.'],
  [
    'console',
    '#2fb8a0',
    '#5b3fd6',
    'Operator "Console" chip and the support-mode bar. Night: teal. Day: violet.',
  ],
  ['on-console', '#04201b', '#ffffff', 'Text on console.'],
  ['success', '#5fd99a', '#1f7a4f', 'Active status.'],
  ['success-soft', '#11261b', '#e6f4ec', 'Active badge, success banner.'],
  ['warning', '#f5c14d', '#8a5800', 'Pending review.'],
  ['warning-soft', '#2a220c', '#fdf2dc', 'Pending badge and banner.'],
  ['danger', '#ff7f8a', '#b4303f', 'Rejected, errors, destructive.'],
  ['on-danger', '#1a0306', '#ffffff', 'Text on a solid danger fill.'],
  ['danger-soft', '#2d1316', '#fde9eb', 'Error banner, rejected badge, Sign out.'],
  ['info', '#8fb8ff', '#2a62b8', 'Suspended, information.'],
  ['info-soft', '#121e31', '#e7effb', 'Info banner, suspended badge.'],
  ['neutral-soft', '#23251f', '#eef0ea', 'Neutral badge (Disabled, Expired).'],
  [
    'data-1',
    '#b4f522',
    '#7c5cf0',
    'Primary series and the active datum. Night: lime. Day: violet.',
  ],
  ['data-2', '#2fb8a0', '#f0603c', 'Second series. Night: teal. Day: coral.'],
  ['data-3', '#a08bff', '#5e8f00', 'Third series.'],
  ['data-4', '#ff8a65', '#2a62b8', 'Fourth series.'],
  ['data-track', '#262823', '#eceee8', 'Inactive bars, ring tracks, empty progress.'],
  ['data-grad-from', '#2fb8a0', '#7c5cf0', 'Gradient progress start.'],
  ['data-grad-to', '#b4f522', '#b4f522', 'Gradient progress end.'],
  [
    'tile-rose',
    '#181916',
    '#ffffff',
    'Stat tile background (tiles are plain cards; colour lives in the icon chip).',
  ],
  ['tile-amber', '#181916', '#ffffff', 'Stat tile.'],
  ['tile-lilac', '#181916', '#ffffff', 'Stat tile.'],
  ['tile-sky', '#181916', '#ffffff', 'Stat tile.'],
  ['tile-mint', '#181916', '#ffffff', 'Stat tile.'],
  ['tile-ink', '#f1f2ee', '#15180f', 'Text on tiles.'],
  ['tile-chip', '#23251f', '#f4f5f2', 'Icon chip inside a tile.'],
  ['tile-rose-ink', '#ff8a65', '#d4492a', 'Tile icon (coral).'],
  ['tile-amber-ink', '#f5c14d', '#8a5800', 'Tile icon (amber).'],
  ['tile-lilac-ink', '#a08bff', '#6a4be0', 'Tile icon (violet).'],
  ['tile-sky-ink', '#8fb8ff', '#2a62b8', 'Tile icon (blue).'],
  ['tile-mint-ink', '#b4f522', '#4f7a00', 'Tile icon (lime).'],
  [
    'hero-1',
    '#12594d',
    '#f6fbe9',
    'Hero gradient start. Night: deep teal. Day: a pale lime wash, so the white dashboard has no black slab.',
  ],
  ['hero-2', '#146a5b', '#eff8d8', 'Hero gradient 38%.'],
  ['hero-3', '#167563', '#e8f5c8', 'Hero gradient 66%.'],
  ['hero-4', '#1a7d69', '#e0f1b6', 'Hero gradient end. Hero text ≥4.5:1 everywhere.'],
  ['hero-ink', '#ffffff', '#15180f', 'Text on the hero.'],
  [
    'hero-dot',
    '#b4f522',
    '#5e8f00',
    'Marker dots inside the hero (Day uses deeper lime to stay visible on the wash).',
  ],
  ['hero-rule', 'rgba(255,255,255,0.2)', 'rgba(21,24,15,0.1)', 'Dividers inside the hero.'],
  [
    'hero-edge',
    'transparent',
    'rgba(94,143,0,0.18)',
    'Hairline around the hero (Day only, to lift it off the canvas).',
  ],
  ['hero-pill', 'rgba(0,0,0,0.24)', 'rgba(21,24,15,0.06)', 'Split pill inside the hero.'],
  [
    'hero-cta',
    '#b4f522',
    '#15180f',
    'Button on the hero. Night lime, Day near-black (lime on a lime wash would vanish).',
  ],
  ['on-hero-cta', '#0c1300', '#ffffff', 'Label on the hero button.'],
  ['dock', 'rgba(32,34,30,0.92)', 'rgba(21,24,15,0.94)', 'Floating dock material.'],
  ['dock-ink', '#a6aa9f', '#c9cfbe', 'Inactive dock icons.'],
  ['dock-on', '#b4f522', '#b4f522', 'Active dock pill.'],
  ['dock-on-ink', '#0c1300', '#0c1300', 'Label on the active dock pill.'],
  ['toast', '#f1f2ee', '#15180f', 'Toast background.'],
  ['on-toast', '#0e0f0d', '#ffffff', 'Toast text.'],
  ['material-bar', 'rgba(14,15,13,0.78)', 'rgba(255,255,255,0.8)', 'Translucent bars (blur 24px).'],
  ['scrim', 'rgba(0,0,0,0.6)', 'rgba(13,16,9,0.32)', 'Behind sheets and dialogs.'],
  ['picker-head', '#2a2c27', '#ece8ff', 'Date picker header.'],
  ['picker-head-ink', '#f1f2ee', '#2b1f6b', 'Text on the picker header.'],
];
const shadows = [
  [
    'shadow-1',
    '0 1px 2px rgba(0,0,0,0.24)',
    '0 1px 2px rgba(20,24,12,0.07)',
    'Soft lower edge on cards and controls.',
  ],
  [
    'shadow-2',
    '0 8px 24px rgba(0,0,0,0.5)',
    '0 4px 14px rgba(20,24,12,0.08)',
    'FAB, popovers, hover lift.',
  ],
  [
    'shadow-3',
    '0 24px 60px rgba(0,0,0,0.6)',
    '0 16px 48px rgba(20,24,12,0.14)',
    'Sheets, dialogs, dock.',
  ],
  [
    'ring',
    '0 0 0 3px rgba(180,245,34,0.55)',
    '0 0 0 3px rgba(124,92,240,0.45)',
    'Focus ring. Night lime, Day violet (lime is too faint on white).',
  ],
];
// Non-colour axes (same in both themes today; a theme may override any of them).
const shape = [
  ['radius-inner', '8px', 'Elements nested in a padded card (concentric: card 16 − padding 8).'],
  ['radius-badge', '6px', 'Badges, role chips, code chips.'],
  ['radius-control', '9px', 'Buttons, inputs, segmented controls, chips.'],
  ['radius-card', '14px', 'Cards, tiles, list groups, tables.'],
  ['radius-dialog', '20px', 'Dialogs, hero, dock.'],
  ['radius-sheet', '24px', 'Bottom sheets (top corners).'],
  ['radius-round', '999px', 'Avatars, FAB, toggles, status dots.'],
];
const size = [
  ['control-lg', '48px', 'Phone controls (touch target ≥44).'],
  ['control-md', '44px', 'Desktop controls.'],
  ['control-sm', '36px', 'Compact buttons in rows (hit area padded to 44).'],
  ['row-h', '56px', 'List rows.'],
  ['fab', '56px', 'Floating action button.'],
  ['sidebar-w', '228px', 'Desktop sidebar.'],
  ['hairline', '1px', 'All borders and separators.'],
];
const space = [
  ['space-1', '4px', 'Icon to label.'],
  ['space-2', '8px', 'Inside a group: label to field, chip to chip.'],
  ['space-3', '12px', 'Between related items: tiles, stacked buttons.'],
  ['space-4', '16px', 'Phone gutter; card padding.'],
  ['space-5', '20px', 'Desktop card padding.'],
  ['space-6', '24px', 'Between groups/sections on phone.'],
  ['space-8', '32px', 'Between sections on desktop; desktop gutter.'],
  ['space-10', '40px', 'Page title to content on desktop.'],
];
const motion = [
  ['dur-fast', '100ms', 'Press feedback.'],
  ['dur-base', '180ms', 'Hover colour, small state changes.'],
  ['dur-slow', '320ms', 'Content swap, sheet.'],
  ['dur-chart', '600ms', 'Chart draw-in, count-up.'],
  ['ease-out', 'cubic-bezier(.2,.8,.2,1)', 'Default curve.'],
  ['stagger', '40ms', 'Card stagger on content swap.'],
];
const families = {
  display:
    '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI Variable Display", "Segoe UI", Inter, Roboto, sans-serif',
  sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", Inter, Roboto, "Helvetica Neue", sans-serif',
  mono: 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace',
};

// ---------- comp: [name, default (usually a sys var), nightOverride?, dayOverride?, usage] ----------
const v = (n) => `var(--${n})`;
const comp = [
  // Button
  ['button-radius', v('radius-control')],
  ['button-h', v('control-lg')],
  ['button-h-sm', v('control-sm')],
  ['button-primary-bg', v('primary')],
  ['button-primary-label', v('on-primary')],
  ['button-primary-bg-hover', v('primary-hover')],
  ['button-primary-label-hover', v('on-primary-hover')],
  ['button-secondary-bg', 'transparent'],
  ['button-secondary-border', v('line-strong')],
  ['button-secondary-label', v('ink')],
  ['button-secondary-bg-hover', v('surface-2')],
  ['button-secondary-border-hover', v('ink')],
  // Light surfaces are almost one shade, so Day gets a clearer fill plus a hairline.
  ['button-tonal-bg', v('surface-2'), undefined, '#e7e9e1'],
  ['button-tonal-border', '#41453c', undefined, '#c4c9b8'],
  ['button-tonal-label', v('ink')],
  ['button-tonal-bg-hover', v('surface-3'), undefined, '#dadecf'],
  ['button-tonal-accent-border', v('accent-line')],
  ['button-tonal-accent-bg-hover', v('accent-soft')],
  ['button-accent-bg', v('accent')],
  ['button-accent-label', v('on-accent')],
  ['button-accent-bg-hover', v('ink')],
  ['button-accent-label-hover', v('canvas')],
  ['button-danger-bg', v('danger')],
  ['button-danger-label', v('on-danger')],
  ['button-danger-tonal-bg', v('danger-soft')],
  ['button-danger-tonal-label', v('danger')],
  ['button-ghost-label', v('link')],
  ['button-ghost-bg-hover', v('surface-2')],
  // Card / list / table
  ['card-bg', v('surface')],
  ['card-border', v('line')],
  ['card-radius', v('radius-card')],
  ['card-shadow', v('shadow-1')],
  ['card-pad', v('space-4')],
  ['list-separator', v('line')],
  ['list-inset', '0px'],
  ['list-row-h', v('row-h')],
  ['list-row-bg-hover', v('surface-2')],
  ['table-head-label', v('muted')],
  ['table-separator', v('line')],
  ['table-row-bg-hover', v('surface-2')],
  // Input
  ['input-bg', v('surface')],
  ['input-border', v('line-strong')],
  ['input-border-focus', v('ink')],
  ['input-radius', v('radius-control')],
  ['input-h', v('control-md')],
  ['input-label', v('ink-2')],
  ['input-placeholder', v('muted')],
  ['input-readonly-bg', v('surface-2')],
  // Tabs, segmented, nav, dock
  ['tab-label', v('muted')],
  ['tab-label-active', v('ink')],
  ['tab-indicator', v('ink'), v('accent'), v('ink')],
  ['tab-count-bg', v('accent')],
  ['tab-count-label', v('on-accent')],
  ['seg-bg', v('surface-2')],
  ['seg-thumb', v('surface'), v('surface-3'), v('surface')],
  ['seg-label', v('muted')],
  ['seg-label-active', v('ink')],
  ['nav-label', v('ink-2')],
  ['nav-bg-hover', v('surface-2')],
  ['nav-bg-active', v('selected')],
  ['nav-label-active', v('on-selected')],
  ['nav-indicator', v('accent')],
  ['dock-bg', v('dock')],
  ['dock-icon', v('dock-ink')],
  ['dock-active-bg', v('dock-on')],
  ['dock-active-label', v('dock-on-ink')],
  // Badge, tile, hero, chart
  ['badge-radius', v('radius-badge')],
  ['chip-radius', v('radius-control')],
  ['tile-bg', v('surface')],
  ['tile-border', v('line')],
  ['tile-label', v('muted')],
  ['tile-value', v('tile-ink')],
  ['tile-chip-bg', v('tile-chip')],
  [
    'hero-bg',
    `linear-gradient(135deg, ${v('hero-1')} 0%, ${v('hero-2')} 38%, ${v('hero-3')} 66%, ${v('hero-4')} 100%)`,
  ],
  ['hero-label', v('hero-ink')],
  ['hero-radius', v('radius-dialog')],
  ['chart-track', v('data-track')],
  ['chart-active', v('data-1')],
  ['progress-fill', `linear-gradient(90deg, ${v('data-grad-from')}, ${v('data-grad-to')})`],
  // Overlays
  ['sheet-bg', v('surface')],
  ['sheet-radius', v('radius-sheet')],
  ['dialog-bg', v('surface')],
  ['dialog-radius', v('radius-dialog')],
  ['overlay-scrim', v('scrim')],
  ['support-bar-bg', v('console')],
  ['support-bar-label', v('on-console')],
  ['focus-ring', v('ring')],
];

const css = () => {
  const sys = (i) =>
    colors
      .map((c) => `--${c[0]}:${c[i]}`)
      .concat(shadows.map((s) => `--${s[0]}:${s[i]}`))
      .join(';');
  const fixed = shape
    .concat(size, space, motion)
    .map((t) => `--${t[0]}:${t[1]}`)
    .join(';');
  const compBase = comp.map((c) => `--${c[0]}:${c[1]}`).join(';');
  const compN = comp
    .filter((c) => c[2])
    .map((c) => `--${c[0]}:${c[2]}`)
    .join(';');
  const compD = comp
    .filter((c) => c[3])
    .map((c) => `--${c[0]}:${c[3]}`)
    .join(';');
  return `.rz-root{${sys(1)};color-scheme:dark}
.rz-root[data-theme="light"]{${sys(2)};color-scheme:light}
.rz-root{${fixed};--font-display:${families.display};--font-sans:${families.sans};--font-mono:${families.mono}}
.rz-root{${compBase}}
.rz-root{${compN}}
.rz-root[data-theme="light"]{${compD}}`;
};
module.exports = { colors, shadows, shape, size, space, motion, comp, families, css };
