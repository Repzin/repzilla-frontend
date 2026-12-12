import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { parseEnv } from './env';

describe('parseEnv', () => {
  const schema = z.object({
    MODE: z.enum(['development', 'production']),
    PORT: z.coerce.number().int().positive(),
  });

  it('returns parsed data for valid input', () => {
    expect(parseEnv(schema, { MODE: 'development', PORT: '5173' })).toEqual({
      MODE: 'development',
      PORT: 5173,
    });
  });

  it('throws a readable error for invalid input', () => {
    expect(() => parseEnv(schema, { MODE: 'staging', PORT: '-1' })).toThrow(
      /Invalid environment configuration/,
    );
  });
});
