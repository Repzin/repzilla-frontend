import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const dir = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@portal': dir('./apps/portal/src'), '@console': dir('./apps/console/src') },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['packages/test-utils/src/setup.ts'],
    include: [
      'scripts/**/*.test.mjs',
      'apps/*/src/**/*.test.{ts,tsx}',
      'packages/*/src/**/*.test.{ts,tsx}',
    ],
    env: { VITE_WORKOS_CLIENT_ID: 'client_test' },
    restoreMocks: true,
    unstubEnvs: true,
  },
});
