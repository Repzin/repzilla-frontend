import { beforeEach, describe, expect, it } from 'vitest';
import { getSupportReason, useSupportModeStore } from './support-mode.store';

describe('support mode store', () => {
  beforeEach(() => useSupportModeStore.getState().exit());

  it('starts empty and sends no reason', () => {
    expect(useSupportModeStore.getState().tenantId).toBeNull();
    expect(getSupportReason('t1')).toBeNull();
  });

  it('enter stores the business and the reason', () => {
    useSupportModeStore.getState().enter('t1', 'Fixing hours');
    expect(useSupportModeStore.getState()).toMatchObject({
      tenantId: 't1',
      reason: 'Fixing hours',
    });
    expect(getSupportReason('t1')).toBe('Fixing hours');
  });

  it('never offers the reason for a different business', () => {
    useSupportModeStore.getState().enter('t1', 'Fixing hours');
    expect(getSupportReason('t2')).toBeNull();
  });

  it('changeReason only applies while in support mode', () => {
    useSupportModeStore.getState().changeReason('ignored');
    expect(getSupportReason('t1')).toBeNull();
    useSupportModeStore.getState().enter('t1', 'a');
    useSupportModeStore.getState().changeReason('b');
    expect(getSupportReason('t1')).toBe('b');
  });

  it('exit is idempotent and clears everything', () => {
    useSupportModeStore.getState().enter('t1', 'a');
    useSupportModeStore.getState().exit();
    useSupportModeStore.getState().exit();
    expect(useSupportModeStore.getState()).toMatchObject({ tenantId: null, reason: null });
  });

  it('resets on sign-out', () => {
    useSupportModeStore.getState().enter('t1', 'a');
    useSupportModeStore.reset();
    expect(getSupportReason('t1')).toBeNull();
  });
});
