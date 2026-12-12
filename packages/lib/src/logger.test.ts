import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger, redact, reportError, setErrorReporter, setLoggerDevMode } from './logger';

describe('logger', () => {
  afterEach(() => {
    setErrorReporter(null);
    setLoggerDevMode(false);
  });

  it('redacts emails, 7+ digit runs, and JWT-like tokens', () => {
    expect(redact('call a@example.com on 0771234567')).toBe(
      'call [redacted-email] on [redacted-digits]',
    );
    expect(redact('Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig')).toBe(
      'Bearer [redacted-token]',
    );
  });

  it('drops unknown context keys and calls error reporter', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reporter = vi.fn();
    setErrorReporter(reporter);

    logger.warn('bad input', { code: 'x', email: 'owner@example.com', secret: 'abc' });
    expect(warnSpy).toHaveBeenCalledWith('bad input', { code: 'x' });

    logger.error('boom', { status: 500, traceId: 't-1', body: { pii: true } });
    expect(errorSpy).toHaveBeenCalledWith('boom', { status: 500, traceId: 't-1' });
    expect(reporter).toHaveBeenCalledWith('boom', { status: 500, traceId: 't-1' });
  });

  it('only emits debug/info when dev mode is enabled', () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    logger.info('hidden');
    expect(infoSpy).not.toHaveBeenCalled();

    setLoggerDevMode(true);
    logger.info('visible');
    expect(infoSpy).toHaveBeenCalledWith('visible');
  });
});

describe('scrubbing for reports', () => {
  afterEach(() => {
    setErrorReporter(null);
  });

  it('removes bearer tokens, support reasons, emails and query strings', () => {
    const out = redact(
      'GET /api/v1/me?email=a@example.com&x=1 failed, Authorization: Bearer abc123.def X-Support-Reason: customer phoned',
    );
    expect(out).not.toMatch(/abc123|customer phoned|a@example\.com|x=1/);
    expect(out).toContain('[redacted-query]');
  });

  it('keeps ordinary question marks', () => {
    expect(redact('What happened? Nothing.')).toBe('What happened? Nothing.');
  });

  it('reportError scrubs the message before it reaches the reporter', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reporter = vi.fn();
    setErrorReporter(reporter);
    reportError(new Error('boom for owner@example.com with Bearer tok_secret'));
    const [message] = reporter.mock.calls[0] ?? [];
    expect(message).toBe('Error: boom for [redacted-email] with Bearer [redacted-token]');
  });
});
