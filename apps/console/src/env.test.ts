import { describe, expect, it } from 'vitest';
import { parseEnv } from '@repzin/lib';
import { envSchema } from './env';

describe('console envSchema', () => {
  const base = { MODE: 'development', DEV: true, PROD: false } as const;

  it('accepts empty string and https origins', () => {
    expect(parseEnv(envSchema, { ...base, VITE_API_ORIGIN: '' }).VITE_API_ORIGIN).toBe('');
    expect(
      parseEnv(envSchema, { ...base, VITE_API_ORIGIN: 'https://api.example.com' }).VITE_API_ORIGIN,
    ).toBe('https://api.example.com');
  });

  it('rejects javascript: and ftp: origins', () => {
    expect(() => parseEnv(envSchema, { ...base, VITE_API_ORIGIN: 'javascript:alert(1)' })).toThrow(
      /Invalid environment configuration/,
    );
    expect(() => parseEnv(envSchema, { ...base, VITE_API_ORIGIN: 'ftp://x' })).toThrow(
      /Invalid environment configuration/,
    );
  });
});
