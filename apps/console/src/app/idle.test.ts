import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from '@repzin/auth';
import { startIdleWatch } from './idle';
import { useIdleStore } from './stores/idle.store';

const MIN = 60_000;

describe('startIdleWatch', () => {
  let stop: () => void = () => {};
  let endSession: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    endSession = vi.spyOn(auth, 'endSession').mockImplementation(() => {});
    stop = startIdleWatch(30);
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
  });

  it('warns at 28 minutes and signs out at 30', () => {
    vi.advanceTimersByTime(27 * MIN);
    expect(useIdleStore.getState().warningOpen).toBe(false);
    vi.advanceTimersByTime(1.5 * MIN);
    expect(useIdleStore.getState().warningOpen).toBe(true);
    expect(endSession).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1.5 * MIN);
    expect(endSession).toHaveBeenCalledWith('idle');
    expect(endSession).toHaveBeenCalledTimes(1);
  });

  it('activity resets the timer and closes the warning', () => {
    vi.advanceTimersByTime(29 * MIN);
    expect(useIdleStore.getState().warningOpen).toBe(true);
    window.dispatchEvent(new Event('pointerdown'));
    expect(useIdleStore.getState().warningOpen).toBe(false);
    vi.advanceTimersByTime(29 * MIN);
    expect(endSession).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2 * MIN);
    expect(endSession).toHaveBeenCalledWith('idle');
  });

  it('activity in another tab resets the timer', async () => {
    vi.useRealTimers();
    stop();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    stop = startIdleWatch(30);
    vi.advanceTimersByTime(25 * MIN);
    const other = new BroadcastChannel('repzin-console-activity');
    other.postMessage({ type: 'activity' });
    await vi.waitFor(
      () => expect(Date.now() - useIdleStore.getState().lastActivityAt).toBeLessThan(MIN),
      {
        interval: 5,
      },
    );
    other.close();
  });
});
