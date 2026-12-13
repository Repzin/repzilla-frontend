export function securityHeaders(
  app: 'portal' | 'console',
  env: { apiOrigin: string; workosHost: string },
): Record<string, string>;
export const HSTS: Record<string, string>;
export const CACHE_RULES: { path: string; headers: Record<string, string> }[];
export function renderHeadersFile(
  headers: Record<string, string>,
  rules?: { path: string; headers: Record<string, string> }[],
): string;
export function originOf(value: string): string;
export function previewHeaders(
  app: 'portal' | 'console',
  env: Record<string, string | undefined>,
): Record<string, string>;
