/** Where a person may be sent after signing in. Anything else becomes `/`. */
export function safeReturnTo(raw: unknown, allowList: readonly RegExp[]): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 512) return '/';
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return '/';
  let url: URL;
  try {
    url = new URL(raw, 'https://placeholder.invalid');
  } catch {
    return '/';
  }
  if (url.origin !== 'https://placeholder.invalid') return '/';
  const path = url.pathname;
  // Encoded slashes or dots can smuggle a second path through a decoder further along.
  if (/%2f|%5c|%2e%2e/i.test(path)) return '/';
  if (!allowList.some((re) => re.test(path))) return '/';
  return path + url.search + url.hash;
}

/** The auth pages (callback, sign-in, login) and dev-only routes are never in an allow-list. */
export const PORTAL_RETURN_TO: readonly RegExp[] = [
  /^\/$/,
  /^\/welcome$/,
  /^\/onboarding(\/[a-z-]+)?$/,
  /^\/b(\/[a-z0-9-]+(\/.*)?)?$/,
];

export const CONSOLE_RETURN_TO: readonly RegExp[] = [
  /^\/$/,
  /^\/businesses(\/.*)?$/,
  /^\/operators$/,
  /^\/accept-invite$/,
];
