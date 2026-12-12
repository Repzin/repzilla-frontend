import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { registerStoreReset } from './registry';

export type SetState<S extends object> = StoreApi<S>['setState'];

export function createStore<S extends object, A extends object>(
  name: string,
  initial: S,
  actions: (set: SetState<S>, get: () => S) => A,
  options?: { resetOnSignOut?: boolean | undefined },
): UseBoundStore<StoreApi<S & A>> & { reset: () => void; storeName: string } {
  const store = create<S & A>()((set, get) => ({
    ...structuredClone(initial),
    ...actions(set as SetState<S>, get),
  }));

  const reset = (): void => {
    store.setState(structuredClone(initial) as Partial<S & A>);
  };

  if (options?.resetOnSignOut !== false) {
    registerStoreReset({ reset });
  }

  return Object.assign(store, { reset, storeName: name });
}
