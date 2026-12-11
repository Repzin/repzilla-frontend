import { beforeEach, describe, expect, it } from 'vitest';
import { bindUserScopedStores, resetAllStores } from '@repzin/lib';
import { useDraftStore } from './draft.store';

const KEY = (id: string) => `repzin.portal.onboardingDraft.v1.${id}`;

describe('draft store', () => {
  beforeEach(() => bindUserScopedStores('user_a'));

  it('keeps values per user and survives a re-bind', async () => {
    useDraftStore.getState().saveStep('business', { tenantName: 'Kandy Lift' });
    expect(localStorage.getItem(KEY('user_a'))).toContain('Kandy Lift');
    bindUserScopedStores('user_b');
    expect(useDraftStore.getState().values).toEqual({});
    bindUserScopedStores('user_a');
    await Promise.resolve();
    expect(useDraftStore.getState().values.tenantName).toBe('Kandy Lift');
  });

  it('only stores the fields of the saved step', () => {
    useDraftStore.getState().saveStep('owner', { ownerName: 'Nimal', tenantName: 'Leak' });
    expect(useDraftStore.getState().values).toEqual({ ownerName: 'Nimal' });
  });

  it('removes the key on sign-out', () => {
    useDraftStore.getState().saveStep('business', { tenantName: 'Kandy Lift' });
    resetAllStores();
    bindUserScopedStores(null);
    expect(localStorage.getItem(KEY('user_a'))).toBeNull();
  });

  it('drops invalid stored data', async () => {
    localStorage.setItem(
      KEY('user_c'),
      JSON.stringify({ state: { values: { tenantName: 42 } }, version: 1 }),
    );
    bindUserScopedStores('user_c');
    await Promise.resolve();
    expect(useDraftStore.getState().values).toEqual({});
  });

  it('moves values into a snapshot on submit and can restore them', () => {
    const store = useDraftStore.getState();
    store.saveStep('business', { tenantName: 'Kandy Lift', tenantCode: 'kandy-lift' });
    store.markSubmitted(useDraftStore.getState().values, '2026-12-11T08:00:00.000Z');
    expect(useDraftStore.getState().values).toEqual({});
    expect(useDraftStore.getState().submitted?.tenantName).toBe('Kandy Lift');
    useDraftStore.getState().restoreFromSubmitted();
    expect(useDraftStore.getState().values.tenantCode).toBe('kandy-lift');
  });
});
