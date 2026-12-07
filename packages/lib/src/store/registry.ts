type Resettable = { reset: () => void };

const registry = new Set<Resettable>();

export function registerStoreReset(store: Resettable): void {
  registry.add(store);
}

/** Called by sign-out and by the cross-tab "user changed" event. */
export function resetAllStores(): void {
  for (const s of registry) {
    s.reset();
  }
}
