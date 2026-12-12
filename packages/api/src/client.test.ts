import { HttpResponse, http } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { buildMe, buildProblem, configureTestApiClient, server } from '@repzin/test-utils';
import { call, configureApiClient } from './client';
import { ApiError } from './errors';

describe('API client', () => {
  it('1. sends bearer token when present and omits Authorization when null', async () => {
    const authHeaders: Array<string | null> = [];
    server.use(
      http.get('*/api/v1/me', ({ request }) => {
        authHeaders.push(request.headers.get('authorization'));
        return HttpResponse.json(buildMe());
      }),
    );

    configureTestApiClient({ getAccessToken: async () => 'tok-1' });
    await call('get', '/api/v1/me');

    configureTestApiClient({ getAccessToken: async () => null });
    await call('get', '/api/v1/me');

    expect(authHeaders).toEqual(['Bearer tok-1', null]);
  });

  it('2. URL-encodes path parameters', async () => {
    let seenPath = '';
    server.use(
      http.get('*/api/v1/tenants/:tenantId', ({ request }) => {
        seenPath = new URL(request.url).pathname;
        return HttpResponse.json({
          id: 't1',
          tenantCode: 'code',
          name: 'Test Gym',
          contactEmail: null,
          contactPhone: null,
          registrationFeeAmount: 0,
          status: 'active',
          version: 1,
        });
      }),
    );

    configureTestApiClient();
    await call('get', '/api/v1/tenants/{tenantId}', { path: { tenantId: 'a/b' } });
    expect(seenPath).toBe('/api/v1/tenants/a%2Fb');
  });

  it('3. single-flights refreshAccessToken on five parallel 401s and retries all five', async () => {
    let token = 'expired-token';
    const refreshAccessToken = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
      token = 'fresh-token';
      return token;
    });

    server.use(
      http.get('*/api/v1/me', ({ request }) => {
        if (request.headers.get('authorization') !== 'Bearer fresh-token') {
          return HttpResponse.json(buildProblem('authentication.required', 401), {
            status: 401,
            headers: { 'content-type': 'application/problem+json' },
          });
        }
        return HttpResponse.json(buildMe());
      }),
    );

    configureApiClient({
      origin: '',
      getAccessToken: async () => token,
      refreshAccessToken,
      onSessionExpired: vi.fn(),
    });

    const results = await Promise.all([
      call('get', '/api/v1/me'),
      call('get', '/api/v1/me'),
      call('get', '/api/v1/me'),
      call('get', '/api/v1/me'),
      call('get', '/api/v1/me'),
    ]);

    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(5);
  });

  it('4. calls onSessionExpired and rejects with ApiError 401 when retry also returns 401', async () => {
    const onSessionExpired = vi.fn();
    server.use(
      http.get('*/api/v1/me', () =>
        HttpResponse.json(buildProblem('authentication.required', 401), {
          status: 401,
          headers: { 'content-type': 'application/problem+json' },
        }),
      ),
    );

    configureTestApiClient({
      refreshAccessToken: async () => 'still-bad',
      onSessionExpired,
    });

    await expect(call('get', '/api/v1/me')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'authentication.required',
    });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('5. calls onSessionExpired without retrying when refreshAccessToken resolves null', async () => {
    let hits = 0;
    const onSessionExpired = vi.fn();
    server.use(
      http.get('*/api/v1/me', () => {
        hits += 1;
        return HttpResponse.json(buildProblem('authentication.required', 401), {
          status: 401,
          headers: { 'content-type': 'application/problem+json' },
        });
      }),
    );

    configureTestApiClient({
      refreshAccessToken: async () => null,
      onSessionExpired,
    });

    await expect(call('get', '/api/v1/me')).rejects.toBeInstanceOf(ApiError);
    expect(hits).toBe(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('6. sends X-Support-Reason only on writes to /api/v1/tenants/...', async () => {
    const seenReasons: Record<string, string | null> = {};
    server.use(
      http.patch('*/api/v1/tenants/:tenantId', ({ request }) => {
        seenReasons.patchTenant = request.headers.get('x-support-reason');
        return HttpResponse.json({
          id: 't1',
          tenantCode: 'code',
          name: 'Updated',
          contactEmail: null,
          contactPhone: null,
          registrationFeeAmount: 0,
          status: 'active',
          version: 2,
        });
      }),
      http.get('*/api/v1/tenants/:tenantId', ({ request }) => {
        seenReasons.getTenant = request.headers.get('x-support-reason');
        return HttpResponse.json({
          id: 't1',
          tenantCode: 'code',
          name: 'Test',
          contactEmail: null,
          contactPhone: null,
          registrationFeeAmount: 0,
          status: 'active',
          version: 1,
        });
      }),
      http.post('*/api/v1/platform/tenants', ({ request }) => {
        seenReasons.postPlatform = request.headers.get('x-support-reason');
        return HttpResponse.json({ tenantId: 't1', status: 'provisioning' }, { status: 201 });
      }),
    );

    configureTestApiClient({ getSupportReason: () => 'Fixing branch hours' });

    await call('patch', '/api/v1/tenants/{tenantId}', {
      path: { tenantId: 't1' },
      body: {
        expectedVersion: 1,
        name: 'Updated',
        contactEmail: null,
        contactPhone: null,
        registrationFeeAmount: 0,
      },
    });
    await call('get', '/api/v1/tenants/{tenantId}', { path: { tenantId: 't1' } });
    await call('post', '/api/v1/platform/tenants', {
      body: {
        tenantName: 'Test Gym',
        tenantCode: 'test-gym',
        contactEmail: null,
        contactPhone: null,
        ownerName: 'Test Owner',
        ownerEmail: 'owner@example.com',
        ownerPhone: null,
        gymName: 'Main',
        gymCode: 'hq',
        gymAddress: null,
        gymPhone: null,
        registrationFeeAmount: 0,
        activateNow: false,
      },
    });

    expect(seenReasons).toEqual({
      patchTenant: 'Fixing branch hours',
      getTenant: null,
      postPlatform: null,
    });
  });

  it('7. never sends X-XSRF-TOKEN even when XSRF-TOKEN cookie is present', async () => {
    let xsrfHeader: string | null = 'unset';
    document.cookie = 'XSRF-TOKEN=abc';
    server.use(
      http.get('*/api/v1/me', ({ request }) => {
        xsrfHeader = request.headers.get('x-xsrf-token');
        return HttpResponse.json(buildMe());
      }),
    );

    configureTestApiClient();
    await call('get', '/api/v1/me');
    expect(xsrfHeader).toBeNull();
  });

  it('8. maps aborted requests to kind canceled and network errors to kind network', async () => {
    server.use(http.get('*/api/v1/me', () => HttpResponse.error()));
    configureTestApiClient();

    await expect(call('get', '/api/v1/me')).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'network',
      status: 0,
      code: 'network.error',
    });

    const controller = new AbortController();
    controller.abort();
    await expect(call('get', '/api/v1/me', { signal: controller.signal })).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'canceled',
      status: 0,
      code: 'request.canceled',
    });
  });

  it('9. returns undefined for 204 and preserves numeric fields on 200', async () => {
    server.use(
      http.post('*/api/v1/tenants/:tenantId/gyms/:gymId/activate', () =>
        HttpResponse.json({
          id: 'g1',
          gymCode: 'hq',
          gymName: 'Main',
          address: null,
          phoneNumber: null,
          status: 'active',
          version: 2,
        }),
      ),
      http.post(
        '*/api/v1/tenants/:tenantId/employees/:employeeId/disable',
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    configureTestApiClient();
    const gym = await call('post', '/api/v1/tenants/{tenantId}/gyms/{gymId}/activate', {
      path: { tenantId: 't1', gymId: 'g1' },
      body: { expectedVersion: 1 },
    });
    expect(gym.version).toBe(2);

    const disableRes = await call(
      'post',
      '/api/v1/tenants/{tenantId}/employees/{employeeId}/disable',
      {
        path: { tenantId: 't1', employeeId: 'e1' },
        body: { expectedVersion: 1 },
      },
    );
    expect(disableRes).toBeUndefined();
  });

  it('10. encodes query parameters via axios', async () => {
    let rawSearch = '';
    server.use(
      http.get('*/api/v1/tenants/:tenantId/employees', ({ request }) => {
        rawSearch = new URL(request.url).search;
        return HttpResponse.json({ items: [], page: 1, pageSize: 25, total: 0 });
      }),
    );

    configureTestApiClient();
    await call('get', '/api/v1/tenants/{tenantId}/employees', {
      path: { tenantId: 't1' },
      query: { q: 'a%b c' },
    });

    expect(rawSearch).toMatch(/^\?q=a%25b(%20|\+)c$/);
  });

  it('asks for the reason of the tenant in the URL, so another business never gets it', async () => {
    const seen: Record<string, string | null> = {};
    server.use(
      http.patch('*/api/v1/tenants/:id', ({ request, params }) => {
        seen[String(params.id)] = request.headers.get('x-support-reason');
        return HttpResponse.json({ id: String(params.id), version: 2, status: 'active' });
      }),
    );
    configureTestApiClient({ getSupportReason: (id) => (id === 't1' ? 'Fixing hours' : null) });
    const body = {
      expectedVersion: 1,
      name: 'X',
      contactEmail: null,
      contactPhone: null,
      registrationFeeAmount: 0,
    };
    await call('patch', '/api/v1/tenants/{tenantId}', { path: { tenantId: 't1' }, body });
    await call('patch', '/api/v1/tenants/{tenantId}', { path: { tenantId: 't2' }, body });
    expect(seen).toEqual({ t1: 'Fixing hours', t2: null });
  });
});
