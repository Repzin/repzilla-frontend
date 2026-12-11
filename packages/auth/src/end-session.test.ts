import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as lib from '@repzin/lib';
import {
  endSession,
  markSignedIn,
  registerSessionHandlers,
  signedOutReasonKey,
} from './end-session';

describe('endSession', () => {
  const calls: string[] = [];
  const post = vi.fn(() => calls.push('broadcast'));
  const signOut = vi.fn(() => {
    calls.push('signOut');
  });
  let queryClient: QueryClient;

  beforeEach(() => {
    calls.length = 0;
    post.mockClear();
    signOut.mockClear();
    queryClient = new QueryClient();
    vi.spyOn(queryClient, 'clear').mockImplementation(() => void calls.push('clear'));
    vi.spyOn(lib, 'resetAllStores').mockImplementation(() => void calls.push('reset'));
    vi.spyOn(lib, 'bindUserScopedStores').mockImplementation(() => void calls.push('unbind'));
    registerSessionHandlers({
      app: 'portal',
      queryClient,
      signOut,
      channel: { post, close: () => {} },
    });
    markSignedIn();
  });

  it('runs its steps in order and signs out to /sign-in', () => {
    endSession('expired');
    expect(calls).toEqual(['broadcast', 'clear', 'reset', 'unbind', 'signOut']);
    expect(sessionStorage.getItem(signedOutReasonKey('portal'))).toBe('expired');
    expect(signOut).toHaveBeenCalledWith({ returnTo: `${window.location.origin}/sign-in` });
  });

  it('runs only once when called three times', () => {
    endSession('expired');
    endSession('expired');
    endSession('user');
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('does not re-broadcast a remote sign-out', () => {
    endSession('remote');
    expect(post).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('can run again after the next sign-in', () => {
    endSession('user');
    markSignedIn();
    endSession('user');
    expect(signOut).toHaveBeenCalledTimes(2);
  });
});
