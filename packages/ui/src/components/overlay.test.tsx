import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '@repzin/test-utils';
import { Button } from './button';
import { ConfirmDialog, Dialog, Sheet } from './overlay';

function Harness({
  children,
}: {
  children: (open: boolean, set: (v: boolean) => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {children(open, setOpen)}
    </>
  );
}

describe('Dialog', () => {
  it('opens with a title, closes on Esc and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <Harness>
        {(open, set) => (
          <Dialog open={open} onOpenChange={set} title="Edit branch" description="Saved instantly">
            <input aria-label="Name" />
          </Dialog>
        )}
      </Harness>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    await user.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Edit branch' });
    expect(dialog).toHaveAccessibleDescription('Saved instantly');
    await expectNoAxeViolations(dialog);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('traps focus inside', async () => {
    const user = userEvent.setup();
    render(
      <Dialog open onOpenChange={() => {}} title="Trap">
        <button type="button">One</button>
      </Dialog>,
    );
    await screen.findByRole('dialog');
    for (let i = 0; i < 6; i++) await user.tab();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
  });
});

describe('Sheet', () => {
  it('renders a titled dialog with a close button', async () => {
    render(
      <Sheet open onOpenChange={() => {}} title="Invite" closeLabel="Close">
        <p>Body</p>
      </Sheet>,
    );
    expect(await screen.findByRole('dialog', { name: 'Invite' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});

describe('ConfirmDialog', () => {
  it('confirms and cancels', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Suspend?"
        confirmLabel="Suspend"
        tone="danger"
        onConfirm={onConfirm}
      />,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
    expect(onConfirm).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('cannot be closed while pending', async () => {
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog
        open
        pending
        onOpenChange={onOpenChange}
        title="Saving"
        confirmLabel="Save"
        onConfirm={() => {}}
      />,
    );
    await screen.findByRole('dialog');
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
