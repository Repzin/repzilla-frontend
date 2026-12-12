import type { ReactNode } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Button } from './button';
import { Avatar } from './brand';
import { ThemeToggle } from './theme-toggle';

export interface AccountMenuProps {
  /** The person's display name. */
  name: string;
  /** Under the name, e.g. an email. */
  detail?: string | undefined;
  triggerLabel: string;
  signOutLabel: string;
  onSignOut: () => void;
  /** Extra content between the name and the theme switch. */
  children?: ReactNode;
}

export function AccountMenu({
  name,
  detail,
  triggerLabel,
  signOutLabel,
  onSignOut,
  children,
}: AccountMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={triggerLabel}
        className="inline-flex size-11 items-center justify-center rounded-round transition-transform active:scale-95"
      >
        <Avatar name={name} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 flex w-72 flex-col gap-3 rounded-card bg-surface p-4 shadow-[var(--shadow-3),inset_0_0_0_1px_var(--line)]"
        >
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{name}</p>
            {detail ? <p className="truncate text-[13px] text-muted">{detail}</p> : null}
          </div>
          {children}
          <ThemeToggle />
          <Menu.Item asChild onSelect={onSignOut}>
            <Button variant="dangerTonal" block>
              {signOutLabel}
            </Button>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
