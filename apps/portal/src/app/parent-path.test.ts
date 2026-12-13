import { describe, expect, it } from 'vitest';
import { parentPath } from './parent-path';

describe('parentPath (portal)', () => {
  it.each([
    ['/b/acme/staff/e1', '/b/acme/staff'],
    ['/b/acme/branches/g1', '/b/acme/branches'],
    ['/b/acme/staff', null],
    ['/b/acme', null],
    ['/b/acme/branches', null],
    ['/welcome', null],
  ])('%s -> %s', (path, expected) => {
    expect(parentPath(path)?.to ?? null).toBe(expected);
  });
});
