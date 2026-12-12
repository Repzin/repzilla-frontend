import { describe, expect, it } from 'vitest';
import {
  address,
  businessName,
  email,
  gymCode,
  money,
  optionalText,
  personName,
  phone,
  reason,
  searchText,
  supportReason,
  tenantCode,
} from './validation';

describe('validation messages', () => {
  const messageOf = (
    schema: { safeParse: (v: unknown) => { error?: { issues: { message: string }[] } } },
    v: string,
  ) => schema.safeParse(v).error?.issues[0]?.message;

  it('gives every failure a user-facing message, never a zod default', () => {
    const failures: [Parameters<typeof messageOf>[0], string][] = [
      [personName, ''],
      [businessName, ''],
      [tenantCode, 'ab'],
      [tenantCode, 'Bad_Code'],
      [gymCode, 'a'],
      [phone, 'abc'],
      [email, 'nope'],
      [reason, ''],
      [supportReason, '😀'],
    ];
    for (const [schema, value] of failures) {
      const message = messageOf(schema, value);
      expect(message, `${value}`).toBeTruthy();
      expect(message).not.toMatch(/^(Too small|Too big|Invalid (string|input|email))/);
    }
    expect(messageOf(personName, '')).toBe('Enter a name');
  });
});

describe('validation primitives', () => {
  it('validates codes, names, email, phone, address, reason, money', () => {
    expect(tenantCode.parse('kandy-gym')).toBe('kandy-gym');
    expect(() => tenantCode.parse('ab')).toThrow();
    expect(() => tenantCode.parse('Bad_Code')).toThrow();

    expect(gymCode.parse('hq')).toBe('hq');
    expect(() => gymCode.parse('a')).toThrow();

    expect(phone.parse('+94771234567')).toBe('+94771234567');
    expect(() => phone.parse('123')).toThrow();

    expect(personName.parse('  Test Owner  ')).toBe('Test Owner');
    expect(() => personName.parse('   ')).toThrow();

    expect(businessName.parse('Kandy Lift Club')).toBe('Kandy Lift Club');
    expect(() => businessName.parse('')).toThrow();

    expect(email.parse('owner@example.com')).toBe('owner@example.com');
    expect(() => email.parse('not-an-email')).toThrow();

    expect(address.parse('123 Main St')).toBe('123 Main St');
    expect(() => address.parse('a'.repeat(501))).toThrow();

    expect(reason.parse('Verified details')).toBe('Verified details');
    expect(() => reason.parse('')).toThrow();

    expect(money.parse(1500.5)).toBe(1500.5);
    expect(() => money.parse(-1)).toThrow();
    expect(() => money.parse(1.234)).toThrow();
  });

  it('enforces printable ASCII without line breaks on supportReason', () => {
    expect(supportReason.parse('Fixing branch hours')).toBe('Fixing branch hours');
    expect(() => supportReason.parse('ශාඛාව')).toThrow();
    expect(() => supportReason.parse('a\nb')).toThrow();
  });

  it('normalizes optionalText and searchText', () => {
    expect(optionalText.parse('   ')).toBeNull();
    expect(optionalText.parse(' hello ')).toBe('hello');
    expect(optionalText.parse(null)).toBeNull();

    expect(searchText.parse('  kandy ')).toBe('kandy');
    expect(searchText.parse('   ')).toBeUndefined();
    expect(searchText.parse('x'.repeat(150))).toBe('x'.repeat(100));
  });
});
