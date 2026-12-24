import type { ComponentProps, ReactNode } from 'react';
import { LayoutGroup } from 'motion/react';
import * as m from 'motion/react-m';
import { cn } from '../lib/cn';
import { renderAs } from '../lib/render-as';

export function Sidebar({
  label,
  header,
  footer,
  children,
  className,
}: {
  label: string;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <aside
      className={cn(
        'sticky top-0 flex h-dvh w-(--sidebar-w) shrink-0 flex-col gap-0.5 self-start overflow-y-auto overscroll-contain bg-(--card-bg) px-3 py-5 shadow-[inset_-1px_0_0_var(--line)]',
        className,
      )}
    >
      {header ? <div className="mb-4 px-3">{header}</div> : null}
      <nav aria-label={label} className="flex flex-col gap-0.5">
        {children}
      </nav>
      {footer ? <div className="mt-auto px-1 pt-4">{footer}</div> : null}
    </aside>
  );
}

export interface NavItemProps {
  /** A bare link element, e.g. <NavLink to="/x" />. */
  link: ReactNode;
  icon: ReactNode;
  label: string;
  active: boolean;
  count?: number | undefined;
}

export function SidebarItem({ link, icon, label, active, count }: NavItemProps) {
  return renderAs(
    link,
    cn(
      'relative flex h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium text-(--nav-label) transition-colors duration-(--dur-base) hover:bg-(--nav-bg-hover) [&_svg]:size-5',
      active &&
        'bg-(--nav-bg-active) font-semibold text-(--nav-label-active) hover:bg-(--nav-bg-active)',
    ),
    <>
      <span
        aria-hidden
        className={cn('inline-flex text-muted', active && 'text-(--nav-indicator)')}
      >
        {icon}
      </span>
      {label}
      {count !== undefined ? (
        <span
          className={cn(
            'ml-auto rounded-badge bg-warning-soft px-1.75 py-0.5 text-xs font-bold text-warning tabular-nums',
            active && 'bg-accent text-on-accent',
          )}
        >
          {count}
        </span>
      ) : null}
    </>,
    active ? { 'aria-current': 'page' } : {},
  );
}

export function Dock({
  label,
  groupId,
  children,
  className,
}: {
  label: string;
  groupId: string;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <LayoutGroup id={groupId}>
      <nav
        aria-label={label}
        className={cn(
          'rz-material flex items-center justify-around gap-1 rounded-dialog bg-(--dock-bg) p-1.5 shadow-[var(--shadow-3),inset_0_0_0_1px_rgba(255,255,255,0.06)] backdrop-blur-xl',
          'mb-[env(safe-area-inset-bottom)]',
          className,
        )}
      >
        {children}
      </nav>
    </LayoutGroup>
  );
}

export function DockItem({ link, icon, label, active }: Omit<NavItemProps, 'count'>) {
  return renderAs(
    link,
    'relative flex h-12 min-w-12 items-center justify-center gap-2 rounded-[14px] px-3.5 text-[15px] font-semibold text-(--dock-icon) transition-colors duration-(--dur-base) hover:text-white [&_svg]:size-[22px]',
    <>
      {active ? (
        <m.span
          layoutId="dock-pill"
          aria-hidden
          className="absolute inset-0 rounded-[14px] bg-(--dock-active-bg)"
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      ) : null}
      <span
        className={cn('relative z-10 inline-flex', active && 'text-(--dock-active-label)')}
        aria-hidden
      >
        {icon}
      </span>
      <span className={cn('relative z-10', active ? 'text-(--dock-active-label)' : 'sr-only')}>
        {label}
      </span>
    </>,
    active ? { 'aria-current': 'page' } : {},
  );
}

export function Fab({
  label,
  children,
  className,
  ...rest
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      {...rest}
      className={cn(
        'inline-flex size-(--fab) items-center justify-center rounded-round bg-(--button-primary-bg) text-(--button-primary-label) shadow-raised transition-[transform,background-color] duration-(--dur-base) hover:-translate-y-0.5 hover:bg-(--button-primary-bg-hover) hover:text-(--button-primary-label-hover) active:scale-95 [&_svg]:size-6',
        className,
      )}
    >
      {children}
    </button>
  );
}
