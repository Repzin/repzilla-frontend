import { z } from 'zod';
import { parseEnv } from '@repzin/lib';

export const envSchema = z.object({
  MODE: z.enum(['development', 'production', 'test']),
  DEV: z.boolean(),
  PROD: z.boolean(),
  // Empty in dev: requests go to the same origin and the Vite proxy forwards /api.
  VITE_API_ORIGIN: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
});

export type Env = z.infer<typeof envSchema>;
export const env: Env = parseEnv(envSchema, import.meta.env);
