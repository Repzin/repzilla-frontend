import { describe, expect, it } from 'vitest';
import {
  EMPTY_VALUES,
  firstInvalidBefore,
  firstInvalidStep,
  toSubmitBody,
  type DraftValues,
} from './schemas';

const valid: DraftValues = {
  tenantName: ' Test Lift Club ',
  tenantCode: 'test-lift-club',
  contactPhone: '',
  contactEmail: '',
  ownerName: 'Nimal Perera',
  ownerPhone: '077 123 4567',
  gymName: 'Main Branch',
  gymCode: 'main',
  gymAddress: '',
  gymPhone: '',
  registrationFeeAmount: '2,500',
};

describe('toSubmitBody', () => {
  it('produces every key', () => {
    const body = toSubmitBody(valid);
    expect(Object.keys(body).sort()).toEqual(
      [
        'contactEmail',
        'contactPhone',
        'gymAddress',
        'gymCode',
        'gymName',
        'gymPhone',
        'ownerName',
        'ownerPhone',
        'registrationFeeAmount',
        'tenantCode',
        'tenantName',
      ].sort(),
    );
  });

  it('turns empty optionals into null and trims names', () => {
    const body = toSubmitBody(valid);
    expect(body.contactEmail).toBeNull();
    expect(body.contactPhone).toBeNull();
    expect(body.gymAddress).toBeNull();
    expect(body.gymPhone).toBeNull();
    expect(body.tenantName).toBe('Test Lift Club');
  });

  it('converts phones to E.164 and the fee to a number', () => {
    const body = toSubmitBody({ ...valid, gymPhone: '071 000 0001' });
    expect(body.ownerPhone).toBe('+94771234567');
    expect(body.gymPhone).toBe('+94710000001');
    expect(body.registrationFeeAmount).toBe(2500);
  });

  it('never sends the owner email', () => {
    expect(toSubmitBody(valid, { email: 'a@example.com' })).not.toHaveProperty('ownerEmail');
  });

  it('throws when a step is invalid', () => {
    expect(() => toSubmitBody({ ...valid, ownerPhone: '12' })).toThrow();
    expect(() => toSubmitBody({})).toThrow();
  });
});

describe('step helpers', () => {
  it('finds the first invalid step', () => {
    expect(firstInvalidStep(valid)).toBeNull();
    expect(firstInvalidStep({ ...valid, gymCode: 'x' })).toBe('branch');
    expect(firstInvalidStep({})).toBe('business');
  });

  it('only checks earlier steps', () => {
    expect(firstInvalidBefore('business', {})).toBeNull();
    expect(firstInvalidBefore('fee', { ...EMPTY_VALUES })).toBe('business');
    expect(firstInvalidBefore('owner', valid)).toBeNull();
  });
});
