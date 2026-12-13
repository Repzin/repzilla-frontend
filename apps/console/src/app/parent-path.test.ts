import { describe, expect, it } from 'vitest';
import { parentPath } from './parent-path';

describe('parentPath (console)', () => {
  it.each([
    ['/businesses/new', '/businesses'],
    ['/businesses/abc', '/businesses'],
    ['/businesses/abc/', '/businesses'],
    ['/businesses/abc/edit', '/businesses/abc'],
    ['/businesses/abc/support/staff/e1', '/businesses/abc/support/staff'],
    ['/businesses/abc/support/branches/g1', '/businesses/abc/support/branches'],
    ['/', null],
    ['/businesses', null],
    ['/operators', null],
    ['/businesses/abc/support/staff', null],
    ['/businesses/abc/support/branches', null],
  ])('%s -> %s', (path, expected) => {
    expect(parentPath(path)?.to ?? null).toBe(expected);
  });
});
