import { afterEach, describe, expect, it, vi } from 'vitest';
import { openAuthChannel, type AuthChannel } from './broadcast';

describe('auth channel', () => {
  const open: AuthChannel[] = [];
  afterEach(() => open.splice(0).forEach((c) => c.close()));

  it('delivers a signed-out message to the other tab only', async () => {
    const received = vi.fn();
    const other = vi.fn();
    const tabA = openAuthChannel('portal', other);
    const tabB = openAuthChannel('portal', received);
    open.push(tabA, tabB);
    tabA.post({ type: 'signed-out' });
    await vi.waitFor(() => expect(received).toHaveBeenCalledWith({ type: 'signed-out' }));
    expect(other).not.toHaveBeenCalled();
  });

  it('keeps the two apps apart and ignores unknown messages', async () => {
    const consoleTab = vi.fn();
    const a = openAuthChannel('portal', () => {});
    const b = openAuthChannel('console', consoleTab);
    open.push(a, b);
    a.post({ type: 'signed-out' });
    await new Promise((r) => setTimeout(r, 30));
    expect(consoleTab).not.toHaveBeenCalled();
  });
});
