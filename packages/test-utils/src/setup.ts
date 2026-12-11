import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetApiClientForTests } from '@repzin/api';
import { bindUserScopedStores, resetAllStores } from '@repzin/lib';
import { server } from './server';

// jsdom has no matchMedia. Default to "no query matches" (phone layout, dark theme).
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }) as MediaQueryList;
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetApiClientForTests();
  bindUserScopedStores(null);
  resetAllStores();
  localStorage.clear();
  sessionStorage.clear();
});

afterAll(() => server.close());
