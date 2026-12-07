import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createPersistedStore, bindUserScopedStores } from './create-persisted-store';
import { createStore } from './create-store';
import { resetAllStores } from './registry';

describe('store helpers', () => {
  afterEach(() => {
    bindUserScopedStores(null);
    resetAllStores();
    localStorage.clear();
  });

  it('resets registered stores on resetAllStores() and skips opt-out stores', () => {
    const a = createStore('a', { count: 0 }, (set) => ({
      inc: () => set((s) => ({ count: s.count + 1 })),
    }));
    const b = createStore('b', { count: 0 }, (set) => ({
      inc: () => set((s) => ({ count: s.count + 1 })),
    }));
    const c = createStore(
      'c',
      { theme: 'dark' },
      (set) => ({ setLight: () => set({ theme: 'light' }) }),
      { resetOnSignOut: false },
    );

    a.getState().inc();
    b.getState().inc();
    c.getState().setLight();
    expect(a.getState().count).toBe(1);
    expect(b.getState().count).toBe(1);
    expect(c.getState().theme).toBe('light');

    resetAllStores();
    expect(a.getState().count).toBe(0);
    expect(b.getState().count).toBe(0);
    expect(c.getState().theme).toBe('light');
  });

  it('persists device-scoped store and clears older versions', () => {
    localStorage.setItem('repzin.portal.x.v0', JSON.stringify({ state: { step: 9 }, version: 0 }));

    const schema = z.object({ step: z.number().int().optional() });
    const useX = createPersistedStore({
      app: 'portal',
      name: 'x',
      version: 1,
      scope: 'device',
      schema,
      initial: { step: 1 },
      actions: (set) => ({ setStep: (step: number) => set({ step }) }),
      partialize: (s) => ({ step: s.step }),
      resetOnSignOut: true,
    });

    expect(localStorage.getItem('repzin.portal.x.v0')).toBeNull();
    useX.getState().setStep(3);
    expect(localStorage.getItem('repzin.portal.x.v1')).toContain('"step":3');

    const useXAgain = createPersistedStore({
      app: 'portal',
      name: 'x',
      version: 1,
      scope: 'device',
      schema,
      initial: { step: 1 },
      actions: (set) => ({ setStep: (step: number) => set({ step }) }),
      partialize: (s) => ({ step: s.step }),
      resetOnSignOut: true,
    });
    expect(useXAgain.getState().step).toBe(3);

    useXAgain.reset();
    expect(useXAgain.getState().step).toBe(1);
    expect(localStorage.getItem('repzin.portal.x.v1')).toBeNull();
  });

  it('drops corrupt JSON or schema-invalid persisted data', () => {
    const schema = z.object({ step: z.number().int().min(1).max(4).optional() });
    localStorage.setItem('repzin.portal.corrupt.v1', '{not-json');

    const s1 = createPersistedStore({
      app: 'portal',
      name: 'corrupt',
      version: 1,
      scope: 'device',
      schema,
      initial: { step: 1 },
      actions: () => ({}),
      partialize: (s) => ({ step: s.step }),
      resetOnSignOut: true,
    });
    expect(s1.getState().step).toBe(1);
    expect(localStorage.getItem('repzin.portal.corrupt.v1')).toBeNull();

    localStorage.setItem(
      'repzin.portal.badshape.v1',
      JSON.stringify({ state: { step: 99 }, version: 1 }),
    );
    const s2 = createPersistedStore({
      app: 'portal',
      name: 'badshape',
      version: 1,
      scope: 'device',
      schema,
      initial: { step: 1 },
      actions: () => ({}),
      partialize: (s) => ({ step: s.step }),
      resetOnSignOut: true,
    });
    expect(s2.getState().step).toBe(1);
    expect(localStorage.getItem('repzin.portal.badshape.v1')).toBeNull();
  });

  it('isolates user-scoped stores per userId and stops writing when unbound', () => {
    const schema = z.object({ draft: z.string().optional() });
    const useDraft = createPersistedStore({
      app: 'portal',
      name: 'draft',
      version: 1,
      scope: 'user',
      schema,
      initial: { draft: '' },
      actions: (set) => ({ setDraft: (draft: string) => set({ draft }) }),
      partialize: (s) => ({ draft: s.draft }),
      resetOnSignOut: true,
    });

    bindUserScopedStores('user-a');
    useDraft.getState().setDraft('A-work');
    expect(localStorage.getItem('repzin.portal.draft.v1.user-a')).toContain('A-work');

    bindUserScopedStores('user-b');
    expect(useDraft.getState().draft).toBe('');

    bindUserScopedStores('user-a');
    expect(useDraft.getState().draft).toBe('A-work');

    bindUserScopedStores(null);
    expect(useDraft.getState().draft).toBe('');
    useDraft.getState().setDraft('should-not-persist');
    expect(localStorage.getItem('repzin.portal.draft.v1.__unbound__')).toBeNull();
  });
});
