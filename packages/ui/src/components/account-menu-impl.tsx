import type { AccountMenuProps } from './account-menu';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Button } from './button';
import { Avatar } from './brand';
import { ThemeToggle } from './theme-toggle';

export default function AccountMenuImpl({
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
        className="inline-flex size-10 items-center justify-center rounded-round transition-transform active:scale-95"
      >
        <Avatar name={name} className="size-8 text-xs" />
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
          <Menu.Item asChild onSelect={(event) => event.preventDefault()}>
            <Button variant="dangerTonal" block onClick={() => onSignOut()}>
              {signOutLabel}
            </Button>
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
