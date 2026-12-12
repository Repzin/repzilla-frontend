import { z } from 'zod';
import { parseEnv } from '@repzin/lib';

export const envSchema = z
  .object({
    MODE: z.enum(['development', 'production', 'test']),
    DEV: z.boolean(),
    PROD: z.boolean(),
    // Empty in dev: requests go to the same origin and the Vite proxy forwards /api.
    VITE_API_ORIGIN: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
    // Shown on the pending/rejected screens (D-14).
    VITE_SUPPORT_EMAIL: z.email().default('support@example.com'),
    VITE_WORKOS_CLIENT_ID: z.string().regex(/^client_[A-Za-z0-9]+$/),
    // Custom auth domain (D-02): host only, no scheme.
    VITE_WORKOS_API_HOSTNAME: z
      .string()
      .regex(/^[a-z0-9.-]+$/)
      .optional(),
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
  });

export type Env = z.infer<typeof envSchema>;
export const env: Env = parseEnv(envSchema, import.meta.env);
