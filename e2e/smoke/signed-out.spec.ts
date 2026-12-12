import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WORKOS_HOST = process.env.VITE_WORKOS_API_HOSTNAME ?? 'auth.example.com';
// Signed-out deep links per app (the API never answers: nothing listens, and every call is blocked).
const DEEP_LINK = { portal: '/b/some-business/staff', console: '/businesses/x' } as const;

type App = keyof typeof DEEP_LINK;
const appOf = (info: { project: { metadata: unknown } }) =>
  (info.project.metadata as { app: App }).app;

/** Nothing leaves the machine: WorkOS and the API are answered here. */
async function isolate(page: Page) {
  await page.route(`https://${WORKOS_HOST}/**`, (route) => route.abort());
  await page.route('**/api/**', (route) => route.abort());
}

function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  return problems;
}

test.beforeEach(async ({ page }) => isolate(page));

test('sign-in screen renders with no console errors or CSP violations', async ({ page }) => {
  const problems = watchConsole(page);
  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: /continue|sign in/i }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
  // Blocked network calls log "Failed to load resource": only our own failures matter here.
  expect(problems.filter((p) => !/Failed to load resource|net::ERR/i.test(p))).toEqual([]);
});

test('sends the security headers', async ({ page }) => {
  const response = await page.goto('/');
  const h = response!.headers();
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['content-security-policy']).not.toMatch(/unsafe-eval/);
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
});

/** Opens a path and returns the WorkOS authorize URL the app sent the browser to, if any. */
async function authorizeUrlFor(page: Page, url: string): Promise<URL | null> {
  let found: URL | null = null;
  page.on('request', (r) => {
    if (r.url().startsWith(`https://${WORKOS_HOST}/`)) found = new URL(r.url());
  });
  await page.goto(url).catch(() => undefined); // the aborted WorkOS navigation ends the page load
  await page.waitForTimeout(1500);
  return found;
}

test('a signed-out deep link goes to WorkOS and keeps only an allowed returnTo', async ({
  page,
  baseURL,
}, info) => {
  const app = appOf(info);
  const url = await authorizeUrlFor(page, `${baseURL}${DEEP_LINK[app]}`);
  expect(url, 'expected a redirect to the WorkOS authorize endpoint').not.toBeNull();
  expect(url!.searchParams.get('client_id')).toBeTruthy();
  const redirect = new URL(url!.searchParams.get('redirect_uri')!);
  expect(redirect.pathname).toBe('/callback');
  expect(redirect.origin).toBe(new URL(baseURL!).origin);
  const state = JSON.parse(url!.searchParams.get('state') ?? '{}') as { returnTo?: string };
  expect(state.returnTo).toBe(DEEP_LINK[app]);
});

test('an open-redirect style link never becomes a returnTo', async ({ page, baseURL }) => {
  for (const path of ['//evil.example/x', '/\\evil.example']) {
    // Built by hand: page.goto('//host') would mean a different site, not a path on this one.
    const url = await authorizeUrlFor(page, `${baseURL}${path}`);
    if (url) {
      const state = JSON.parse(url.searchParams.get('state') ?? '{}') as { returnTo?: string };
      expect(state.returnTo ?? '').not.toMatch(/evil/);
    }
    expect(
      new URL(page.url()).origin === new URL(baseURL!).origin ||
        page.url().startsWith('chrome-error'),
    ).toBe(true);
  }
});

test('an unknown route shows the 404 page with a link home', async ({ page }) => {
  await page.goto('/no/such/page');
  await expect(
    page
      .getByRole('heading', { name: /not found/i })
      .or(page.getByText(/not found/i))
      .first(),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /home/i })).toBeVisible();
});

test('theme: Day sets data-theme=light and survives a reload', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'repzin.shared.theme.v1',
      JSON.stringify({ state: { preference: 'light' }, version: 1 }),
    ),
  );
  await page.goto('/sign-in');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

for (const scheme of ['dark', 'light'] as const) {
  test(`no accessibility violations in ${scheme === 'dark' ? 'Night' : 'Day'}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ['/sign-in', '/no/such/page']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, `${path} (${scheme})`).toEqual([]);
    }
  });
}

test('reduced motion: no transform animations on the sign-in screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/sign-in');
  const offenders = await page.evaluate(() =>
    [...document.querySelectorAll('*')]
      .filter((el) => {
        const s = getComputedStyle(el);
        const t =
          parseFloat(s.transitionDuration) * (s.transitionDuration.includes('ms') ? 0.001 : 1);
        const a =
          parseFloat(s.animationDuration) * (s.animationDuration.includes('ms') ? 0.001 : 1);
        return (
          (s.transitionProperty.includes('transform') && t > 0.05) ||
          (s.animationName !== 'none' && a > 0.05)
        );
      })
      .map((el) => el.tagName),
  );
  expect(offenders).toEqual([]);
});
