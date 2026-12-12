import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import type { paths } from './schema';
import { ApiError } from './errors';

export type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface ApiClientConfig {
  /** '' in dev (same origin, through the Vite proxy) or an absolute https origin in production. */
  origin: string;
  /** Current access token from @repzin/auth, or null when signed out. Never stored here. */
  getAccessToken: () => Promise<string | null>;
  /** Force a refresh. Resolve null when the session can't be refreshed. */
  refreshAccessToken: () => Promise<string | null>;
  /** Called when a request is still 401 after one refresh. Must be idempotent (many requests can fail at once). */
  onSessionExpired: () => void;
  /**
   * Console support mode only: the operator's reason for writes inside `tenantId`, or null. The tenant is
   * passed so a reason given for one business can never ride on a request to another.
   */
  getSupportReason?: (tenantId: string) => string | null;
}

const WRITE_METHODS = new Set(['post', 'put', 'patch', 'delete']);
const SUPPORT_REASON_PATHS = /^\/api\/v1\/tenants\/([^/?#]+)/;
type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

let config: ApiClientConfig | null = null;
let http: AxiosInstance | null = null;
let refreshing: Promise<string | null> | null = null;

export function configureApiClient(next: ApiClientConfig): void {
  config = next;
  http = createHttp(next.origin);
}

function requireConfig(): ApiClientConfig {
  if (!config) throw new Error('API client used before configureApiClient()');
  return config;
}

/** Single-flight: ten parallel 401s cause one refresh. */
function refreshOnce(cfg: ApiClientConfig): Promise<string | null> {
  refreshing ??= cfg
    .refreshAccessToken()
    .catch(() => null)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function createHttp(origin: string): AxiosInstance {
  const instance = axios.create({
    baseURL: origin,
    timeout: 15_000,
    headers: { Accept: 'application/json' },
    withCredentials: false, // Bearer tokens only, no cookies, so no CSRF surface
    withXSRFToken: false,
    xsrfCookieName: '', // an empty name stops axios reading any XSRF cookie
  });

  instance.interceptors.request.use(async (req) => {
    const cfg = requireConfig();
    const token = await cfg.getAccessToken();
    if (token) req.headers.set('Authorization', `Bearer ${token}`);

    const method = (req.method ?? 'get').toLowerCase();
    const tenantId = SUPPORT_REASON_PATHS.exec(req.url ?? '')?.[1];
    if (tenantId && WRITE_METHODS.has(method)) {
      const reason = cfg.getSupportReason?.(decodeURIComponent(tenantId)) ?? null;
      if (reason) req.headers.set('X-Support-Reason', reason);
    }
    return req;
  });

  instance.interceptors.response.use(undefined, async (error: unknown) => {
    if (!axios.isAxiosError(error)) throw error;
    const cfg = requireConfig();
    const original = error.config as RetriableConfig | undefined;

    if (error.response?.status === 401 && original && !original._retried) {
      original._retried = true;
      const token = await refreshOnce(cfg);
      if (token) return instance.request(original);
    }
    if (error.response?.status === 401) cfg.onSessionExpired();

    if (axios.isCancel(error)) throw ApiError.fromNoResponse('canceled');
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      throw ApiError.fromNoResponse('timeout');
    }
    if (!error.response) throw ApiError.fromNoResponse('network');
    throw ApiError.fromResponse({
      status: error.response.status,
      data: error.response.data,
      headers: {
        'retry-after':
          typeof error.response.headers['retry-after'] === 'string'
            ? error.response.headers['retry-after']
            : undefined,
      },
    });
  });

  return instance;
}

// ---------- typed call() over the generated `paths` ----------

type Operation<P extends keyof paths, M extends HttpMethod> = NonNullable<
  paths[P][M & keyof paths[P]]
>;
export type MethodsOf<P extends keyof paths> = {
  [M in HttpMethod]: [Operation<P, M>] extends [never] ? never : M;
}[HttpMethod];

type Present<T> = [NonNullable<T>] extends [never] ? false : true;
type PathParamsOf<O> = O extends { parameters: { path: infer X } } ? X : never;
type QueryOf<O> = O extends { parameters: { query?: infer Q } } ? Q : never;
type BodyOf<O> = O extends { requestBody: { content: { 'application/json': infer B } } }
  ? B
  : never;
type JsonOf<R> = R extends { content: { 'application/json': infer B } } ? B : void;
type SuccessOf<O> = O extends { responses: infer R }
  ? R extends { 200: infer S }
    ? JsonOf<S>
    : R extends { 201: infer S }
      ? JsonOf<S>
      : void
  : never;

export type CallOptions<O> = (Present<PathParamsOf<O>> extends true
  ? { path: PathParamsOf<O> }
  : { path?: never }) &
  (Present<QueryOf<O>> extends true ? { query?: NonNullable<QueryOf<O>> } : { query?: never }) &
  (Present<BodyOf<O>> extends true ? { body: BodyOf<O> } : { body?: never }) & {
    signal?: AbortSignal | undefined;
  };
type NeedsOptions<O> = Present<PathParamsOf<O>> extends true ? true : Present<BodyOf<O>>;
export type ResponseOf<P extends keyof paths, M extends MethodsOf<P>> = SuccessOf<Operation<P, M>>;

export async function call<P extends keyof paths, M extends MethodsOf<P>>(
  method: M,
  path: P,
  ...args: NeedsOptions<Operation<P, M>> extends true
    ? [options: CallOptions<Operation<P, M>>]
    : [options?: CallOptions<Operation<P, M>>]
): Promise<ResponseOf<P, M>> {
  if (!http) throw new Error('API client used before configureApiClient()');
  const opts = (args[0] ?? {}) as {
    path?: Record<string, string>;
    query?: Record<string, unknown>;
    body?: unknown;
    signal?: AbortSignal | undefined;
  };
  const response = await http.request({
    method,
    url: buildPath(path as string, opts.path),
    ...(opts.query ? { params: opts.query } : {}),
    ...(opts.body !== undefined ? { data: opts.body } : {}),
    ...(opts.signal ? { signal: opts.signal } : {}),
  });
  return (response.status === 204 ? undefined : response.data) as ResponseOf<P, M>;
}

function buildPath(template: string, params: Record<string, string> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params[name];
    if (!value) throw new Error(`Missing path parameter "${name}" for ${template}`);
    return encodeURIComponent(value);
  });
}

/** Tests only: forget configuration and any refresh in flight. */
export function resetApiClientForTests(): void {
  config = null;
  http = null;
  refreshing = null;
}
