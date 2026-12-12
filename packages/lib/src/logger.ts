export type LogContext = {
  code?: string | undefined;
  status?: number | undefined;
  traceId?: string | undefined;
  route?: string | undefined;
  kind?: string | undefined;
};

type ErrorReporter = (message: string, context?: LogContext) => void;

const ALLOWED_KEYS = new Set<keyof LogContext>(['code', 'status', 'traceId', 'route', 'kind']);
const JWT_RE = /\beyJ[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){1,2}\b/g;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}/gi;
const DIGITS_RE = /\d{7,}/g;
const BEARER_RE = /\bBearer\s+(?!\[redacted)[^\s,;]+/gi;
const SUPPORT_REASON_RE = /x-support-reason\W+[^\n\r]*/gi;
const QUERY_RE = /(?<=[\w/])\?[^\s#'"]+/g;

let reporter: ErrorReporter | null = null;
let devMode = false;

export function setErrorReporter(fn: ErrorReporter | null): void {
  reporter = fn;
}

export function setLoggerDevMode(enabled: boolean): void {
  devMode = enabled;
}

export function redact(message: string): string {
  return message
    .replace(SUPPORT_REASON_RE, 'X-Support-Reason: [redacted-reason]')
    .replace(JWT_RE, '[redacted-token]')
    .replace(BEARER_RE, 'Bearer [redacted-token]')
    .replace(QUERY_RE, '?[redacted-query]')
    .replace(EMAIL_RE, '[redacted-email]')
    .replace(DIGITS_RE, '[redacted-digits]');
}

function sanitizeContext(context?: Record<string, unknown>): LogContext | undefined {
  if (!context) return undefined;
  const out: LogContext = {};
  let hasAny = false;
  for (const key of ALLOWED_KEYS) {
    const val = context[key];
    if (key === 'status' && typeof val === 'number') {
      out.status = val;
      hasAny = true;
    } else if (key !== 'status' && typeof val === 'string') {
      out[key] = redact(val);
      hasAny = true;
    }
  }
  return hasAny ? out : undefined;
}

function emit(
  level: 'debug' | 'info' | 'warn' | 'error',
  message: string,
  context?: Record<string, unknown>,
): void {
  const safeMessage = redact(message);
  const safeContext = sanitizeContext(context);

  if (level === 'error') {
    reporter?.(safeMessage, safeContext);
  }
  if ((level === 'debug' || level === 'info') && !devMode) {
    return;
  }

  const args: unknown[] = safeContext ? [safeMessage, safeContext] : [safeMessage];
  // oxlint-disable-next-line no-console
  console[level](...args);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>): void =>
    emit('debug', message, context),
  info: (message: string, context?: Record<string, unknown>): void =>
    emit('info', message, context),
  warn: (message: string, context?: Record<string, unknown>): void =>
    emit('warn', message, context),
  error: (message: string, context?: Record<string, unknown>): void =>
    emit('error', message, context),
};

/** Reports an unexpected error (global handlers, error boundaries). The message is scrubbed like any log line. */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : `Non-error thrown: ${String(error)}`;
  logger.error(message, context);
}
