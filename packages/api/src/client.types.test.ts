import { expectTypeOf, test } from 'vitest';
import { call } from './client';

test('call() is typed from the spec', () => {
  const me = () => call('get', '/api/v1/me');
  expectTypeOf(me).returns.resolves.toHaveProperty('emailVerified');

  // @ts-expect-error unknown path
  void (() => call('get', '/api/v1/nope'));
  // @ts-expect-error wrong method for the path
  void (() => call('delete', '/api/v1/me'));
  // @ts-expect-error missing path params
  void (() => call('get', '/api/v1/tenants/{tenantId}'));
  // @ts-expect-error missing body
  void (() => call('post', '/api/v1/onboarding/submit'));
  // `total` is an integer in the spec, so it is a plain number
  const staff = () =>
    call('get', '/api/v1/tenants/{tenantId}/employees', { path: { tenantId: 't' } });
  expectTypeOf(staff).returns.resolves.toHaveProperty('total').toEqualTypeOf<number>();
  // @ts-expect-error a GET takes no body
  void (() => call('get', '/api/v1/me', { body: {} }));
});
