import { describe, expect, it } from 'vitest';
import { ApiError, errorMessage, isApiError } from './errors';

describe('ApiError and errorMessage', () => {
  it('splits empty-key formErrors from fieldErrors on ProblemDetails', () => {
    const err = ApiError.fromResponse({
      status: 400,
      data: {
        type: 'about:blank',
        title: 'Validation failed',
        status: 400,
        detail: 'Sensitive detail text should not leak into message',
        code: 'validation.failed',
        traceId: 'trace-123',
        errors: {
          '': ['Request-level'],
          tenantCode: ['Taken'],
        },
      },
      headers: {},
    });

    expect(isApiError(err)).toBe(true);
    expect(err.formErrors).toEqual(['Request-level']);
    expect(err.fieldErrors).toEqual({ tenantCode: ['Taken'] });
    expect(err.traceId).toBe('trace-123');
    expect(errorMessage(err)).toBe('Please check the highlighted fields.');
  });

  it('uses the HTTP response status over a differing body status', () => {
    const err = ApiError.fromResponse({
      status: 409,
      data: { status: 500, code: 'tenant.code_taken', title: 'Conflict' },
      headers: {},
    });
    expect(err.status).toBe(409);
    expect(err.message).toBe('409 tenant.code_taken');
  });

  it('handles non-JSON HTML bodies defensively on 502', () => {
    const err = ApiError.fromResponse({
      status: 502,
      data: '<html><body>Bad Gateway</body></html>',
      headers: {},
    });
    expect(err.code).toBe('internal.error');
    expect(err.title).toBe('Request failed');
    expect(err.status).toBe(502);
  });

  it('parses retry-after seconds header', () => {
    const err = ApiError.fromResponse({
      status: 429,
      data: { code: 'rate_limit.exceeded' },
      headers: { 'retry-after': '30' },
    });
    expect(err.retryAfterSeconds).toBe(30);
    expect(errorMessage(err)).toBe('Too many attempts. Please wait a moment and try again.');
  });

  it('keeps unknown error codes and returns fallback copy', () => {
    const err = ApiError.fromResponse({
      status: 418,
      data: { code: 'custom.teapot', detail: 'secret-body-text' },
      headers: {},
    });
    expect(err.code).toBe('custom.teapot');
    expect(errorMessage(err)).toBe(
      'Something went wrong. Try again, and if it keeps happening, contact support with the reference below.',
    );
    expect(err.message).not.toContain('secret-body-text');
  });
});
