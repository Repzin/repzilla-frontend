// Security and caching headers for both apps. Used by vite.config.ts (preview), build-hosting.mjs (dist) and the tests.

/**
 * @param {'portal'|'console'} app
 * @param {{ apiOrigin: string, workosHost: string }} env
 * @returns {Record<string, string>}
 */
export function securityHeaders(app, { apiOrigin, workosHost }) {
  const connect = ["'self'", apiOrigin, workosHost ? `https://${workosHost}` : '']
    .filter(Boolean)
    .join(' ');
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    // 'unsafe-inline' is for styles only: Radix dialogs/menus use react-remove-scroll, which injects a <style>
    // tag to lock page scroll, and CSP would block it. Never loosen script-src.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect}`,
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // A plain-http API origin only happens in local previews / CI; upgrading would break those calls.
    ...(apiOrigin.startsWith('http://') ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': app === 'console' ? 'no-referrer' : 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'X-Robots-Tag': 'noindex, nofollow',
  };
}

/** Host only (not preview). Set once the real domain serves HTTPS (D-02). */
export const HSTS = { 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains' };

export const CACHE_RULES = [
  { path: '/assets/*', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' } },
  { path: '/index.html', headers: { 'Cache-Control': 'no-cache' } },
  { path: '/', headers: { 'Cache-Control': 'no-cache' } },
];

/** Renders the `_headers` file (Cloudflare Pages / Netlify format). */
export function renderHeadersFile(headers, rules = CACHE_RULES) {
  const block = (path, h) =>
    [path, ...Object.entries(h).map(([k, v]) => `  ${k}: ${v}`)].join('\n');
  return [block('/*', headers), ...rules.map((r) => block(r.path, r.headers))].join('\n\n') + '\n';
}

/** Origin of an `http(s)://host[:port]/...` URL, or '' when the value is empty ('same origin' in dev). */
export function originOf(value) {
  return value ? new URL(value).origin : '';
}

/** Headers for `vite preview`: same rules as production, API origin from VITE_API_ORIGIN (empty = same origin proxy). */
export function previewHeaders(app, env) {
  return securityHeaders(app, {
    apiOrigin: originOf(env.VITE_API_ORIGIN ?? ''),
    workosHost: env.VITE_WORKOS_API_HOSTNAME ?? '',
  });
}
