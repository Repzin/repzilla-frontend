// Review rule: No tokens, no server data in any persisted store.
import { z } from 'zod';
import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { logger } from '../logger';
import { registerStoreReset } from './registry';

type UserScopedHandle = {
  rebind: (userId: string | null) => void;
};

type LoosePartial<S extends object> = {
  [K in keyof S]?: S[K] | undefined;
};

const userScopedStores = new Set<UserScopedHandle>();
let currentUserId: string | null = null;

function buildStorageKey(
  app: 'portal' | 'console' | 'shared',
  name: string,
  version: number,
  scope: 'device' | 'user',
  userId: string | null,
): string {
  const base = `repzin.${app}.${name}.v${version}`;
  if (scope === 'device') return base;
  return userId ? `${base}.${userId}` : `${base}.__unbound__`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function purgeOlderVersions(
  app: 'portal' | 'console' | 'shared',
  name: string,
  currentVersion: number,
): void {
  if (typeof localStorage === 'undefined') return;
  const pattern = new RegExp(
    `^repzin\\.${escapeRegex(app)}\\.${escapeRegex(name)}\\.v(\\d+)(?:\\.|$)`,
  );
  const toRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const match = pattern.exec(key);
    if (match && Number(match[1]) < currentVersion) {
      toRemove.push(key);
    }
  }
  for (const key of toRemove) {
    localStorage.removeItem(key);
  }
}

function stripUndefined<S extends object>(obj: LoosePartial<S>): Partial<S> {
  const out: Partial<S> = {};
  for (const key of Object.keys(obj) as Array<keyof S>) {
    const val = obj[key];
    if (val !== undefined) {
      out[key] = val;
    }
  }
  return out;
}

function createSafeStorage(
  storeName: string,
  scope: 'device' | 'user',
  isBound: () => boolean,
): StateStorage {
  return {
    getItem: (key) => {
      if (typeof localStorage === 'undefined') return null;
      if (scope === 'user' && !isBound()) return null;
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      try {
        JSON.parse(raw);
        return raw;
      } catch {
        localStorage.removeItem(key);
        logger.warn('store.invalid', { code: storeName });
        return null;
      }
    },
    setItem: (key, value) => {
      if (typeof localStorage === 'undefined') return;
      if (scope === 'user' && !isBound()) return;
      localStorage.setItem(key, value);
    },
    removeItem: (key) => {
      if (typeof localStorage === 'undefined') return;
      if (scope === 'user' && !isBound()) return;
      localStorage.removeItem(key);
    },
  };
}

export function createPersistedStore<S extends object, A extends object>(opts: {
  app: 'portal' | 'console' | 'shared';
  name: string;
  version: number;
  scope: 'device' | 'user';
  schema: z.ZodType<LoosePartial<S>>;
  initial: S;
  actions: (set: StoreApi<S>['setState'], get: () => S) => A;
  partialize: (s: S) => LoosePartial<S>;
  resetOnSignOut: boolean;
}): UseBoundStore<StoreApi<S & A>> & {
  reset: () => void;
  persist: {
    clearStorage: () => void;
    setOptions: (o: { name?: string }) => void;
    rehydrate: () => void | Promise<void>;
  };
} {
  purgeOlderVersions(opts.app, opts.name, opts.version);

  let activeUserId: string | null = opts.scope === 'user' ? currentUserId : null;
  let currentKey = buildStorageKey(opts.app, opts.name, opts.version, opts.scope, activeUserId);
  const isBound = () => opts.scope === 'device' || activeUserId !== null;

  const storage = createJSONStorage<LoosePartial<S>>(() =>
    createSafeStorage(opts.name, opts.scope, isBound),
  );

  const store = create<S & A>()(
    persist(
      (set, get) => ({
        ...structuredClone(opts.initial),
        ...opts.actions(set as StoreApi<S>['setState'], get),
      }),
      {
        name: currentKey,
        version: opts.version,
        storage,
        skipHydration: opts.scope === 'user',
        partialize: (state) => opts.partialize(state),
        merge: (persisted, current) => {
          if (persisted === undefined || persisted === null) {
            return current;
          }
          const parsed = opts.schema.safeParse(persisted);
          if (!parsed.success) {
            if (typeof localStorage !== 'undefined' && isBound()) {
              localStorage.removeItem(currentKey);
            }
            logger.warn('store.invalid', { code: opts.name });
            return { ...current, ...structuredClone(opts.initial) };
          }
          return { ...current, ...stripUndefined(parsed.data) };
        },
      },
    ),
  );

  const reset = (): void => {
    store.setState(structuredClone(opts.initial) as Partial<S & A>);
    store.persist.clearStorage();
  };

  if (opts.resetOnSignOut) {
    registerStoreReset({ reset });
  }

  if (opts.scope === 'user') {
    userScopedStores.add({
      rebind: (userId) => {
        // Detach before resetting state so setState doesn't overwrite the previous user's key.
        activeUserId = null;
        currentKey = buildStorageKey(opts.app, opts.name, opts.version, 'user', userId);
        store.persist.setOptions({ name: currentKey });
        store.setState(structuredClone(opts.initial) as Partial<S & A>);
        if (userId !== null) {
          activeUserId = userId;
          void store.persist.rehydrate();
        }
      },
    });
  }

  return Object.assign(store, { reset });
}

export function bindUserScopedStores(userId: string | null): void {
  currentUserId = userId;
  for (const handle of userScopedStores) {
    handle.rebind(userId);
  }
}
