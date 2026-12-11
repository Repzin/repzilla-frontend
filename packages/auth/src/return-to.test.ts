import { describe, expect, it } from 'vitest';
import { CONSOLE_RETURN_TO, PORTAL_RETURN_TO, safeReturnTo } from './return-to';

describe('safeReturnTo', () => {
  it.each([
    '//evil.example.com',
    '/\\evil.example.com',
    'https://evil.example.com',
    'javascript:alert(1)',
    '/callback',
    '/sign-in',
    '/login',
    '/__playground',
    '/%2F%2Fevil.example.com',
    '/' + 'a'.repeat(600),
    null,
    42,
    {},
    undefined,
    '',
  ])('sends %j to /', (raw) => {
    expect(safeReturnTo(raw, PORTAL_RETURN_TO)).toBe('/');
  });

  it('keeps an allowed portal path, query and hash unchanged', () => {
    expect(safeReturnTo('/b/kandy-lift-club/branches?x=1', PORTAL_RETURN_TO)).toBe(
      '/b/kandy-lift-club/branches?x=1',
    );
    expect(safeReturnTo('/onboarding/status', PORTAL_RETURN_TO)).toBe('/onboarding/status');
    expect(safeReturnTo('/welcome#top', PORTAL_RETURN_TO)).toBe('/welcome#top');
  });

  it('uses the console allow-list for the console', () => {
    expect(safeReturnTo('/businesses/123', CONSOLE_RETURN_TO)).toBe('/businesses/123');
    expect(safeReturnTo('/b/x', CONSOLE_RETURN_TO)).toBe('/');
    expect(safeReturnTo('/operators', CONSOLE_RETURN_TO)).toBe('/operators');
  });
});
