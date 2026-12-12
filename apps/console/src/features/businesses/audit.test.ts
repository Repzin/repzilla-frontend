import { describe, expect, it } from 'vitest';
import { describeAudit } from './audit';

describe('describeAudit', () => {
  it.each([
    ['tenant.activated', 'Business activated', 'active'],
    ['tenant.suspended', 'Business suspended', 'suspended'],
    ['tenant.restored', 'Business restored', 'active'],
    ['gym.updated', 'Branch updated', 'neutral'],
    ['employee.invitation_revoked', 'Staff member invitation revoked', 'rejected'],
    ['employee.invited', 'Staff member invited', 'pending'],
    ['thing.happened', 'Thing happened', 'neutral'],
    ['odd', 'Odd', 'neutral'],
  ])('%s', (action, label, tone) => {
    expect(describeAudit(action)).toEqual({ label, tone });
  });
});
