import { defineConfig, devices } from '@playwright/test';

const PORTAL = 4173;
const CONSOLE = 4174;
const sizes = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
} as const;

const projects = (['portal', 'console'] as const).flatMap((app) =>
  (Object.keys(sizes) as (keyof typeof sizes)[]).map((size) => ({
    name: `${app}-${size}`,
    metadata: { app },
    testDir: './e2e/smoke',
    use: {
      ...devices['Desktop Chrome'],
      viewport: sizes[size],
      baseURL: `http://localhost:${app === 'portal' ? PORTAL : CONSOLE}`,
    },
  })),
);

// Build first with CI_PREVIEW=1 (see .gitlab-ci.yml); the servers only serve apps/*/dist with the real headers.
export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: { trace: 'on-first-retry' },
  projects,
  webServer: [
    {
      command: `npm run preview -w @repzin/portal -- --port ${PORTAL} --strictPort`,
      url: `http://localhost:${PORTAL}`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run preview -w @repzin/console -- --port ${CONSOLE} --strictPort`,
      url: `http://localhost:${CONSOLE}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
