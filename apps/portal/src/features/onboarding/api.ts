import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, call, isApiError, qk } from '@repzin/api';
import { tenantCode, useDebouncedValue } from '@repzin/lib';
import type { CodeStatus } from '@repzin/ui';
import type { SubmitBody } from './schemas';

export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (employeeId: string) =>
      call('post', '/api/v1/invitations/{employeeId}/accept', { path: { employeeId } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.me() }),
  });
}

export function useSubmitApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SubmitBody) => call('post', '/api/v1/onboarding/submit', { body }),
    // Never retried: the default for mutations, and the button is disabled while pending.
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.me() }),
  });
}

const DEBOUNCE_MS = 400;
const DEFAULT_PAUSE_SECONDS = 60;

export interface CodeAvailability {
  status: CodeStatus;
  message: string | undefined;
  /** True when Continue must stay disabled. */
  blocking: boolean;
}

/**
 * Business ID availability. "Available" is a hint, not a reservation: submit can still say taken.
 * Debounced, cached 30 s per code, never retried, and paused after a 429.
 */
export function useCodeAvailability(code: string): CodeAvailability {
  const debounced = useDebouncedValue(code, DEBOUNCE_MS);
  const valid = tenantCode.safeParse(code).success;
  const debouncedValid = tenantCode.safeParse(debounced).success;
  const [pausedUntil, setPausedUntil] = useState<number | null>(null);
  const paused = pausedUntil !== null;

  useEffect(() => {
    if (pausedUntil === null) return;
    const timer = setTimeout(() => setPausedUntil(null), Math.max(0, pausedUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [pausedUntil]);

  const query = useQuery({
    queryKey: qk.codeAvailability(debounced),
    queryFn: async ({ signal }) => {
      try {
        return await call('get', '/api/v1/onboarding/tenant-code-availability', {
          query: { code: debounced },
          signal,
        });
      } catch (error) {
        if (isApiError(error) && error.code === 'rate_limit.exceeded') {
          setPausedUntil(Date.now() + (error.retryAfterSeconds ?? DEFAULT_PAUSE_SECONDS) * 1000);
        }
        throw error;
      }
    },
    enabled: debouncedValid && !paused,
    staleTime: 30_000,
    retry: false,
  });

  if (code.trim() === '') return { status: 'idle', message: undefined, blocking: false };
  if (!valid) {
    return {
      status: 'invalid',
      message: 'Use a–z, 0–9 and dashes, at least 3 characters.',
      blocking: true,
    };
  }
  if (paused || query.error instanceof ApiError) {
    const limited =
      paused || (query.error instanceof ApiError && query.error.code === 'rate_limit.exceeded');
    return {
      status: 'error',
      message: limited ? 'Too many checks. Wait a moment.' : "Couldn't check this ID right now.",
      blocking: false,
    };
  }
  if (debounced !== code || query.isFetching || query.data === undefined) {
    return { status: 'checking', message: 'Checking…', blocking: false };
  }
  if (query.data.available) {
    return { status: 'available', message: `${code} is available`, blocking: false };
  }
  return { status: 'taken', message: 'That Business ID is taken. Try another.', blocking: true };
}
