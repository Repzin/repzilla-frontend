import type { ComponentProps, ReactNode } from 'react';
import { Ban, CircleCheck, CircleX, Clock, Minus, ShieldCheck, Terminal } from 'lucide-react';
import { cva } from 'class-variance-authority';
import { cn } from '../lib/cn';

export type StatusTone = 'pending' | 'active' | 'suspended' | 'rejected' | 'neutral';

const TONES: Record<StatusTone, { icon: ReactNode; label: string; className: string }> = {
  pending: { icon: <Clock />, label: 'Pending', className: 'bg-warning-soft text-warning' },
  active: { icon: <CircleCheck />, label: 'Active', className: 'bg-success-soft text-success' },
  suspended: { icon: <Ban />, label: 'Suspended', className: 'bg-info-soft text-info' },
  rejected: { icon: <CircleX />, label: 'Rejected', className: 'bg-danger-soft text-danger' },
  neutral: { icon: <Minus />, label: 'Unknown', className: 'bg-neutral-soft text-muted' },
};

const badge =
  'inline-flex h-6 items-center gap-1 rounded-(--badge-radius) px-2 text-xs font-semibold tracking-[0.01em] whitespace-nowrap [&_svg]:size-3.5';

/** Icon + word + colour: status is never colour-only. */
export function StatusBadge({
  tone,
  children,
  className,
  ...rest
}: ComponentProps<'span'> & { tone: StatusTone }) {
  const t = TONES[tone];
  return (
    <span {...rest} className={cn(badge, t.className, className)}>
      <span aria-hidden className="inline-flex">
        {t.icon}
      </span>
      {children ?? t.label}
    </span>
  );
}

const roleChip = cva(
  'inline-flex h-[22px] items-center gap-1 rounded-(--badge-radius) px-2 text-xs font-semibold',
  {
    variants: {
      kind: {
        role: 'bg-ink text-canvas',
        operator: 'bg-(--support-bar-bg) text-(--support-bar-label)',
        brand: 'bg-accent text-on-accent',
      },
    },
    defaultVariants: { kind: 'role' },
  },
);

export function RoleChip({
  kind = 'role',
  children,
  className,
  ...rest
}: ComponentProps<'span'> & { kind?: 'role' | 'operator' | 'brand' }) {
  return (
    <span {...rest} className={cn(roleChip({ kind }), className)}>
      {kind === 'operator' ? <Terminal aria-hidden className="size-3" /> : null}
      {kind === 'brand' ? <ShieldCheck aria-hidden className="size-3" /> : null}
      {children}
    </span>
  );
}
