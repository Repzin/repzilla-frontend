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
      {header ? <div className="mb-5 border-b border-line px-3 pb-5">{header}</div> : null}
      <nav aria-label={label} className="flex flex-col gap-1">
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
      'relative flex h-11 items-center gap-3 rounded-control px-3 text-[15px] font-medium text-(--nav-label) transition-colors duration-(--dur-base) hover:bg-(--nav-bg-hover) hover:inset-ring hover:inset-ring-current/10 [&_svg]:size-5',
      active &&
        'inset-ring inset-ring-current/15 bg-(--nav-bg-active) font-semibold text-(--nav-label-active) hover:bg-(--nav-bg-active)',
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
          'rz-material flex items-center justify-start gap-1 overflow-x-auto rounded-dialog bg-(--dock-bg) p-1.5 shadow-[var(--shadow-3),inset_0_0_0_1px_rgba(255,255,255,0.15)] backdrop-blur-xl',
          'mb-[env(safe-area-inset-bottom)]',
          className,
        )}
      >
        {children}
      </nav>
    </LayoutGroup>
  );
}

export function DockItem({ link, icon, label, active, count }: NavItemProps) {
  return renderAs(
    link,
    'relative flex h-14 min-w-16 flex-1 flex-col items-center justify-center gap-1 rounded-[14px] px-1 text-[11px] font-medium text-(--dock-icon) transition-colors duration-(--dur-base) hover:text-white [&_svg]:size-[22px]',
    <>
      {active ? (
        <m.span
          layoutId="dock-pill"
          aria-hidden
          className="absolute inset-0 rounded-[14px] bg-(--dock-active-bg) inset-ring inset-ring-current/15"
          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        />
      ) : null}
      <span
        className={cn('relative z-10 inline-flex', active && 'text-(--dock-active-label)')}
        aria-hidden
      >
        {icon}
      </span>
      {count !== undefined && (
        <span className="absolute top-0.5 right-1 z-10 min-w-4 rounded-full bg-warning-soft px-1 text-center text-[11px] leading-4 font-bold text-warning tabular-nums">
          {count > 99 ? '99+' : count}
        </span>
      )}
      <span className={cn('relative z-10', active && 'text-(--dock-active-label)')}>{label}</span>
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
        'inline-flex size-(--fab) items-center justify-center rounded-round bg-(--button-primary-bg) text-(--button-primary-label) shadow-raised transition-[background-color] duration-(--dur-base) hover:bg-(--button-primary-bg-hover) hover:text-(--button-primary-label-hover) [&_svg]:size-6',
        className,
      )}
    >
      {children}
    </button>
  );
}
