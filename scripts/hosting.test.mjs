import { describe, expect, it } from 'vitest';
import { originOf, previewHeaders, renderHeadersFile, securityHeaders } from './hosting.mjs';

const env = { apiOrigin: 'https://api.example.com', workosHost: 'auth.example.com' };

describe('securityHeaders', () => {
  it('never allows eval or inline scripts', () => {
    const csp = securityHeaders('portal', env)['Content-Security-Policy'];
    const script = csp.split('; ').find((d) => d.startsWith('script-src'));
    expect(script).toBe("script-src 'self'");
    expect(csp).not.toContain('unsafe-eval');
    // The one allowed loosening: inline styles (react-remove-scroll), never scripts.
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
  });
  it('allows only the API and auth hosts to be called', () => {
    const csp = securityHeaders('console', env)['Content-Security-Policy'];
    expect(csp).toContain("connect-src 'self' https://api.example.com https://auth.example.com");
    expect(csp).toContain("frame-ancestors 'none'");
  });
  it('console sends no referrer', () => {
    expect(securityHeaders('console', env)['Referrer-Policy']).toBe('no-referrer');
    expect(securityHeaders('portal', env)['Referrer-Policy']).toBe(
      'strict-origin-when-cross-origin',
    );
  });
  it('does not force https upgrades for a plain-http local API', () => {
    const local = securityHeaders('portal', {
      apiOrigin: 'http://localhost:9',
      workosHost: 'auth.example.com',
    });
    expect(local['Content-Security-Policy']).not.toContain('upgrade-insecure-requests');
    expect(securityHeaders('portal', env)['Content-Security-Policy']).toContain(
      'upgrade-insecure-requests',
    );
  });
  it('omits an empty auth host and derives origins', () => {
    expect(
      securityHeaders('portal', { apiOrigin: '', workosHost: '' })['Content-Security-Policy'],
    ).toContain("connect-src 'self';");
    expect(originOf('https://api.example.com/x/y')).toBe('https://api.example.com');
    expect(originOf('')).toBe('');
    expect(
      previewHeaders('console', {
        VITE_API_ORIGIN: 'https://api.example.com',
        VITE_WORKOS_API_HOSTNAME: 'auth.example.com',
      })['Referrer-Policy'],
    ).toBe('no-referrer');
  });
  it('renders the _headers format', () => {
    const out = renderHeadersFile(securityHeaders('portal', env));
    expect(out.startsWith('/*\n  Content-Security-Policy: ')).toBe(true);
    expect(out).toContain('/assets/*\n  Cache-Control: public, max-age=31536000, immutable');
    expect(out).toContain('/index.html\n  Cache-Control: no-cache');
  });
});
