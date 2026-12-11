import { describe, expect, it } from 'vitest';
import { parseEnv } from '@repzin/lib';
import { envSchema } from './env';

describe('console envSchema', () => {
  const base = {
    MODE: 'development',
    DEV: true,
    PROD: false,
    VITE_WORKOS_CLIENT_ID: 'client_01ABC',
  } as const;
  const invalid = /Invalid environment configuration/;

  it('accepts empty string and https origins', () => {
    expect(parseEnv(envSchema, { ...base, VITE_API_ORIGIN: '' }).VITE_API_ORIGIN).toBe('');
    expect(
      parseEnv(envSchema, { ...base, VITE_API_ORIGIN: 'https://api.example.com' }).VITE_API_ORIGIN,
    ).toBe('https://api.example.com');
  });

  it('rejects javascript: and ftp: origins', () => {
    expect(() => parseEnv(envSchema, { ...base, VITE_API_ORIGIN: 'javascript:alert(1)' })).toThrow(
      invalid,
    );
    expect(() => parseEnv(envSchema, { ...base, VITE_API_ORIGIN: 'ftp://x' })).toThrow(invalid);
  });

  it('requires a WorkOS client id', () => {
    const { VITE_WORKOS_CLIENT_ID: _omit, ...rest } = base;
    expect(() => parseEnv(envSchema, rest)).toThrow(invalid);
    expect(() => parseEnv(envSchema, { ...base, VITE_WORKOS_CLIENT_ID: 'nope' })).toThrow(invalid);
  });

  it('requires the custom auth domain in production', () => {
    const prod = { ...base, MODE: 'production', DEV: false, PROD: true } as const;
    expect(() => parseEnv(envSchema, prod)).toThrow(invalid);
    expect(
      parseEnv(envSchema, { ...prod, VITE_WORKOS_API_HOSTNAME: 'auth.example.com' }).PROD,
    ).toBe(true);
  });

  it('accepts a host only, not a URL', () => {
    expect(() => parseEnv(envSchema, { ...base, VITE_WORKOS_API_HOSTNAME: 'https://x' })).toThrow(
      invalid,
    );
  });

  it('allows a short idle limit only in dev', () => {
    expect(parseEnv(envSchema, { ...base, VITE_IDLE_MINUTES: '3' }).VITE_IDLE_MINUTES).toBe(3);
    const prod = {
      ...base,
      MODE: 'production',
      DEV: false,
      PROD: true,
      VITE_WORKOS_API_HOSTNAME: 'auth.example.com',
    } as const;
    expect(() => parseEnv(envSchema, { ...prod, VITE_IDLE_MINUTES: '3' })).toThrow(invalid);
    expect(parseEnv(envSchema, prod).VITE_IDLE_MINUTES).toBe(30);
  });
});
