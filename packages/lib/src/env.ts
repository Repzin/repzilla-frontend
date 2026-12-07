import { z } from 'zod';

/** Validates the app's env at startup. Throws a readable error so a misconfigured build fails fast. */
export function parseEnv<S extends z.ZodType>(schema: S, raw: unknown): z.infer<S> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
