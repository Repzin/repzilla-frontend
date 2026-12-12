import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAllStores } from '@repzin/lib';
import { toast, useToastStore } from '../stores/toast.store';
import { ThemeToggle } from './theme-toggle';
import { useThemeStore } from '../stores/theme.store';
import { Toaster } from './toaster';

describe('toast store', () => {
  it('caps the queue at 3, dropping the oldest', () => {
    for (const n of [1, 2, 3, 4]) toast.info(`message ${n}`);
    const messages = useToastStore.getState().toasts.map((t) => t.message);
    expect(messages).toEqual(['message 2', 'message 3', 'message 4']);
  });

  it('is emptied by resetAllStores()', () => {
    toast.success('hi');
    resetAllStores();
    expect(useToastStore.getState().toasts).toEqual([]);
  });
});

describe('Toaster', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('auto-dismisses success after 5s and error after 8s', () => {
    render(<Toaster />);
    act(() => {
      toast.success('Saved');
      toast.error('Failed');
    });
    expect(screen.getByText('Saved')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5100));
    expect(screen.queryByText('Saved')).toBeNull();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByText('Failed')).toBeNull();
  });

  it('pauses while hovered', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Toaster />);
    act(() => {
      toast.info('Hold on');
    });
    await user.hover(screen.getByText('Hold on'));
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByText('Hold on')).toBeInTheDocument();
    await user.unhover(screen.getByText('Hold on'));
    act(() => vi.advanceTimersByTime(5100));
    expect(screen.queryByText('Hold on')).toBeNull();
  });

  it('Copy details writes exactly the reference', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<Toaster />);
    act(() => {
      toast.error('Could not save', { reference: 'abc123' });
    });
    await user.click(screen.getByRole('button', { name: 'Copy details' }));
    expect(writeText).toHaveBeenCalledWith('Reference: abc123');
  });
});

describe('ThemeToggle', () => {
  it('switches the stored preference', async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('radio', { name: 'Day' }));
    expect(useThemeStore.getState().preference).toBe('light');
    expect(screen.getByRole('radio', { name: 'Day' })).toBeChecked();
  });
});
