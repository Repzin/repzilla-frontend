import { z } from 'zod';

export type ErrorKind = 'http' | 'network' | 'timeout' | 'canceled';

export const ERROR_CODES = [
  'authentication.required',
  'authentication.email_not_verified',
  'authorization.forbidden',
  'employee.already_exists',
  'employee.invalid_transition',
  'employee.last_owner',
  'gym.code_taken',
  'gym.inactive',
  'invitation.email_mismatch',
  'invitation.expired',
  'invitation.not_sent',
  'onboarding.application_already_open',
  'operator.already_exists',
  'operator.last_active',
  'resource.not_found',
  'resource.version_conflict',
  'support.reason_required',
  'tenant.code_taken',
  'tenant.invalid_transition',
  'tenant.not_active',
  'tenant.owner_not_ready',
  'tenant.suspended',
  'validation.failed',
  'rate_limit.exceeded',
  'http.error',
  'internal.error',
  'request.method_not_allowed',
  'request.unsupported_media_type',
] as const;

export type KnownErrorCode =
  (typeof ERROR_CODES)[number] | 'network.error' | 'network.timeout' | 'request.canceled';

export type ErrorCode = KnownErrorCode | (string & {});

const looseProblemSchema = z
  .object({
    title: z.string().optional(),
    status: z.number().optional(),
    detail: z.string().nullable().optional(),
    code: z.string().optional(),
    traceId: z.string().nullable().optional(),
    errors: z.record(z.string(), z.array(z.string())).optional(),
  })
  .passthrough();

function codeFromStatus(status: number): ErrorCode {
  if (status === 401) return 'authentication.required';
  if (status === 403) return 'authorization.forbidden';
  if (status === 404) return 'resource.not_found';
  if (status === 429) return 'rate_limit.exceeded';
  if (status >= 500) return 'internal.error';
  return 'http.error';
}

function parseRetryAfter(value: string | undefined): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    return Math.max(0, Math.ceil((dateMs - Date.now()) / 1000));
  }
  return null;
}

export class ApiError extends Error {
  // erasableSyntaxOnly forbids constructor parameter properties: declare fields explicitly.
  override readonly name = 'ApiError';
  readonly kind: ErrorKind;
  readonly status: number;
  readonly code: ErrorCode;
  readonly title: string;
  readonly detail: string | null;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
  readonly formErrors: readonly string[];
  readonly traceId: string | null;
  readonly retryAfterSeconds: number | null;

  private constructor(init: {
    kind: ErrorKind;
    status: number;
    code: ErrorCode;
    title: string;
    detail: string | null;
    fieldErrors: Readonly<Record<string, readonly string[]>>;
    formErrors: readonly string[];
    traceId: string | null;
    retryAfterSeconds: number | null;
  }) {
    super(`${init.status} ${init.code}`);
    this.kind = init.kind;
    this.status = init.status;
    this.code = init.code;
    this.title = init.title;
    this.detail = init.detail;
    this.fieldErrors = init.fieldErrors;
    this.formErrors = init.formErrors;
    this.traceId = init.traceId;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }

  static fromResponse(input: {
    status: number;
    data: unknown;
    headers: Record<string, string | undefined>;
  }): ApiError {
    const parsed = looseProblemSchema.safeParse(input.data);
    const retryAfterSeconds = parseRetryAfter(input.headers['retry-after']);

    if (!parsed.success) {
      return new ApiError({
        kind: 'http',
        status: input.status,
        code: codeFromStatus(input.status),
        title: 'Request failed',
        detail: null,
        fieldErrors: {},
        formErrors: [],
        traceId: null,
        retryAfterSeconds,
      });
    }

    const body = parsed.data;
    const code =
      typeof body.code === 'string' && body.code.trim().length > 0
        ? body.code
        : codeFromStatus(input.status);
    const title =
      typeof body.title === 'string' && body.title.trim().length > 0
        ? body.title
        : 'Request failed';
    const detail = typeof body.detail === 'string' && body.detail.length > 0 ? body.detail : null;
    const traceId =
      typeof body.traceId === 'string' && body.traceId.length > 0 ? body.traceId : null;

    const rawErrors = body.errors ?? {};
    const formErrors = rawErrors[''] ? [...rawErrors['']] : [];
    const fieldErrors: Record<string, readonly string[]> = {};
    for (const [key, messages] of Object.entries(rawErrors)) {
      if (key !== '') {
        fieldErrors[key] = [...messages];
      }
    }

    return new ApiError({
      kind: 'http',
      status: input.status,
      code,
      title,
      detail,
      fieldErrors,
      formErrors,
      traceId,
      retryAfterSeconds,
    });
  }

  static fromNoResponse(kind: 'network' | 'timeout' | 'canceled'): ApiError {
    const code: ErrorCode =
      kind === 'network'
        ? 'network.error'
        : kind === 'timeout'
          ? 'network.timeout'
          : 'request.canceled';
    const title =
      kind === 'network'
        ? 'Network error'
        : kind === 'timeout'
          ? 'Request timed out'
          : 'Request canceled';

    return new ApiError({
      kind,
      status: 0,
      code,
      title,
      detail: null,
      fieldErrors: {},
      formErrors: [],
      traceId: null,
      retryAfterSeconds: null,
    });
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

const FRIENDLY_MESSAGES: Record<string, string> = {
  'authentication.required': 'Your session has ended. Please sign in again.',
  'authentication.email_not_verified': 'Please verify your email address to continue.',
  'authorization.forbidden': "You don't have access to do that.",
  'employee.already_exists': 'This person is already on your team.',
  'employee.invalid_transition':
    "This staff member can't be changed that way right now. Refresh and try again.",
  'employee.last_owner': 'A business needs at least one owner. Add another owner first.',
  'gym.code_taken': 'That branch code is already used in this business.',
  'gym.inactive': 'This branch is inactive. Activate it first.',
  'invitation.email_mismatch':
    'This invitation was sent to a different email address. Sign in with that address.',
  'invitation.expired': 'This invitation has expired. Ask for a new one.',
  'invitation.not_sent': "Saved, but the invitation email couldn't be sent. You can resend it.",
  'onboarding.application_already_open': 'You already have an application under review.',
  'member.join_link_unavailable':
    'This registration link is unavailable. Ask the gym for its current link.',
  'purchase.capacity': 'The selected members exceed this package’s included member count.',
  'purchase.member_ineligible': 'Select active members with approved registrations at this gym.',
  'purchase.overlap': 'A selected member already has a subscription covering these dates.',
  'purchase.package_changed': 'The package changed. Reload its details before confirming payment.',
  'purchase.request_conflict': 'This request was already used for different purchase details.',
  'purchase.dates': 'Choose a start date that supports this package’s duration.',
  'registration.exists': 'This member already has a registration at this branch.',
  'registration.other_branch': 'Close the current branch registration before approving another.',
  'registration.invalid_transition': 'This registration can no longer move to the selected status.',
  'operator.already_exists': 'This person is already an operator.',
  'operator.last_active': "You can't disable the last active operator.",
  'resource.not_found': "We couldn't find that. It may have been removed.",
  'resource.version_conflict': 'Someone else changed this while you were editing.',
  'support.reason_required': 'Add a support reason before making changes.',
  'tenant.code_taken': 'That Business ID is taken. Try another.',
  'tenant.invalid_transition': "This business can't be changed that way in its current status.",
  'tenant.not_active': "This business isn't active yet.",
  'tenant.owner_not_ready': "The owner hasn't accepted their invitation yet.",
  'tenant.suspended': 'This business is suspended. Changes are turned off.',
  'rate_limit.exceeded': 'Too many attempts. Please wait a moment and try again.',
  'validation.failed': 'Please check the highlighted fields.',
  'network.error': 'You seem to be offline. Check your connection and try again.',
  'network.timeout': 'The server took too long to respond. Try again.',
};

const FALLBACK_MESSAGE =
  'Something went wrong. Try again, and if it keeps happening, contact support with the reference below.';

export function errorMessage(e: unknown): string {
  if (!isApiError(e)) return FALLBACK_MESSAGE;
  return FRIENDLY_MESSAGES[e.code] ?? FALLBACK_MESSAGE;
}
