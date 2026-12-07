import '@testing-library/jest-dom/vitest';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetApiClientForTests } from '@repzin/api';
import { bindUserScopedStores, resetAllStores } from '@repzin/lib';
import { server } from './server';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  server.resetHandlers();
  resetApiClientForTests();
  bindUserScopedStores(null);
  resetAllStores();
  localStorage.clear();
  sessionStorage.clear();
});

afterAll(() => server.close());
