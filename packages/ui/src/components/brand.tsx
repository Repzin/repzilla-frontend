import { Dumbbell } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { RoleChip } from './status-badge';

export function Wordmark({ className, ...rest }: ComponentProps<'span'>) {
  return (
    <span
      {...rest}
      className={cn(
        'inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-[-0.03em]',
        className,
      )}
    >
      <span className="inline-grid size-8 place-items-center rounded-control bg-primary text-on-primary">
        <Dumbbell aria-hidden className="size-5" />
      </span>
      Repzin
    </span>
  );
}

/** The raster logo only reads on dark surfaces (D-15), so it renders only when `onDark` is true. */
export function Logo({
  onDark,
  src = '/repzin-logo.png',
  className,
}: {
  onDark: boolean;
  src?: string;
  className?: string | undefined;
}) {
  if (!onDark) return null;
  return <img src={src} alt="Repzin" className={cn('h-7 w-auto', className)} />;
}

export function Avatar({ name, className }: { name: string; className?: string | undefined }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-round bg-accent-soft text-sm font-bold text-ink shadow-[inset_0_0_0_1px_var(--button-tonal-border)]',
        className,
      )}
    >
      <span aria-hidden>{initials}</span>
    </span>
  );
}

export function AppHeader({
  name,
  role,
  roleKind = 'role',
  actions,
  className,
}: {
  name: string;
  role?: string | undefined;
  roleKind?: 'role' | 'operator' | 'brand';
  actions?: ReactNode;
  className?: string | undefined;
}) {
  return (
    <header className={cn('flex items-center gap-2.5', className)}>
      <span className="min-w-0 truncate text-[15px] leading-tight font-semibold tracking-[-0.005em]">
        {name}
      </span>
      {role ? (
        <RoleChip kind={roleKind} className="shrink-0 max-[380px]:hidden">
          {role}
        </RoleChip>
      ) : null}
      {actions ? <div className="ml-auto flex min-w-0 items-center gap-2">{actions}</div> : null}
    </header>
  );
}
