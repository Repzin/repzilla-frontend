import { describe, expect, it, vi } from 'vitest';
import { applyServerErrors } from './forms';

describe('applyServerErrors', () => {
  const known = ['tenantName', 'tenantCode'];

  it('sets known fields and focuses only the first', () => {
    const setError = vi.fn();
    const left = applyServerErrors(
      setError,
      { tenantName: ['Too long'], tenantCode: ['Taken'] },
      [],
      known,
    );
    expect(left).toEqual([]);
    expect(setError).toHaveBeenNthCalledWith(
      1,
      'tenantName',
      { type: 'server', message: 'Too long' },
      { shouldFocus: true },
    );
    expect(setError).toHaveBeenNthCalledWith(
      2,
      'tenantCode',
      { type: 'server', message: 'Taken' },
      { shouldFocus: false },
    );
  });

  it('returns unknown keys, the empty key and formErrors', () => {
    const setError = vi.fn();
    const left = applyServerErrors(
      setError,
      { gymCode: ['Nope'], '': ['Request-level'] },
      ['Form-level'],
      known,
    );
    expect(setError).not.toHaveBeenCalled();
    expect(left).toEqual(['Form-level', 'Nope', 'Request-level']);
  });
});
