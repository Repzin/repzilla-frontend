import { z } from 'zod';
import { parseEnv } from '@repzin/lib';

export const envSchema = z
  .object({
    MODE: z.enum(['development', 'production', 'test']),
    DEV: z.boolean(),
    PROD: z.boolean(),
    // Empty in dev: requests go to the same origin and the Vite proxy forwards /api.
    VITE_API_ORIGIN: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
    VITE_WORKOS_CLIENT_ID: z.string().regex(/^client_[A-Za-z0-9]+$/),
    // Custom auth domain (D-02): host only, no scheme.
    VITE_WORKOS_API_HOSTNAME: z
      .string()
      .regex(/^[a-z0-9.-]+$/)
      .optional(),
    // Idle sign-out minutes. Only dev may use less than 30 (so it can be tested quickly).
    VITE_IDLE_MINUTES: z.coerce.number().int().min(1).max(30).default(30),
  })
  .superRefine((env, ctx) => {
    if (env.PROD && !env.VITE_WORKOS_API_HOSTNAME) {
      ctx.addIssue({
        code: 'custom',
        path: ['VITE_WORKOS_API_HOSTNAME'],
        message:
          'production builds must use the custom auth domain, so the refresh token is an httpOnly cookie',
      });
    }
    if (env.PROD && env.VITE_IDLE_MINUTES !== 30) {
      ctx.addIssue({
        code: 'custom',
        path: ['VITE_IDLE_MINUTES'],
        message: 'the idle limit is fixed at 30 minutes in production',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;
export const env: Env = parseEnv(envSchema, import.meta.env);
