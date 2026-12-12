import { afterEach, describe, expect, it, vi } from 'vitest';
import { installGlobalErrorHandlers } from './global-handlers';
import { setErrorReporter } from './logger';

describe('installGlobalErrorHandlers', () => {
  afterEach(() => {
    setErrorReporter(null);
    sessionStorage.clear();
  });

  it('reports uncaught errors with secrets scrubbed', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reporter = vi.fn();
    setErrorReporter(reporter);
    const stop = installGlobalErrorHandlers();
    window.dispatchEvent(
      new ErrorEvent('error', { error: new Error('failed for owner@example.com') }),
    );
    stop();
    expect(reporter).toHaveBeenCalledWith('Error: failed for [redacted-email]', { kind: 'window' });
  });

  it('reports unhandled rejections', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reporter = vi.fn();
    setErrorReporter(reporter);
    const stop = installGlobalErrorHandlers();
    const event = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.assign(event, { reason: new Error('nope') });
    window.dispatchEvent(event);
    stop();
    expect(reporter).toHaveBeenCalledWith('Error: nope', { kind: 'unhandled-rejection' });
  });

  it('stops listening after cleanup', () => {
    const reporter = vi.fn();
    setErrorReporter(reporter);
    installGlobalErrorHandlers()();
    const event = new Event('unhandledrejection') as PromiseRejectionEvent;
    Object.assign(event, { reason: new Error('x') });
    window.dispatchEvent(event);
    expect(reporter).not.toHaveBeenCalled();
  });
});
