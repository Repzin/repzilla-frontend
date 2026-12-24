import { lazy, type ReactNode } from 'react';
import { Avatar } from './brand';
import { LazyBoundary } from './lazy-boundary';

export interface AccountMenuProps {
  /** The person's display name. */
  name: string;
  /** Under the name, e.g. an email. */
  detail?: string | undefined;
  triggerLabel: string;
  signOutLabel: string;
  onSignOut: () => void | Promise<void>;
  /** Extra content between the name and the theme switch. */
  children?: ReactNode;
}

// The dropdown (Radix menu + popper) is ~25 KB gzip, so it loads after first paint.
const AccountMenuImpl = lazy(() => import('./account-menu-impl'));

export function AccountMenu(props: AccountMenuProps) {
  return (
    <LazyBoundary
      fallback={
        <span aria-hidden className="inline-flex size-10 items-center justify-center rounded-round">
          <Avatar name={props.name} className="size-8 text-xs" />
        </span>
      }
    >
      <AccountMenuImpl {...props} />
    </LazyBoundary>
  );
}
