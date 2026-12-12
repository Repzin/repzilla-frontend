import type { ComponentProps, ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cn } from '../lib/cn';

export type BannerTone = 'info' | 'success' | 'warning' | 'danger';

const TONES = {
  info: { icon: Info, box: 'bg-info-soft', glyph: 'text-info' },
  success: { icon: CircleCheck, box: 'bg-success-soft', glyph: 'text-success' },
  warning: { icon: TriangleAlert, box: 'bg-warning-soft', glyph: 'text-warning' },
  danger: { icon: CircleAlert, box: 'bg-danger-soft', glyph: 'text-danger' },
} as const;

export interface BannerProps extends Omit<ComponentProps<'div'>, 'title'> {
  tone?: BannerTone;
  title?: ReactNode;
  action?: ReactNode;
}

export function Banner({
  tone = 'info',
  title,
  action,
  className,
  children,
  ...rest
}: BannerProps) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      {...rest}
      className={cn(
        'flex items-start gap-3 rounded-control px-3.5 py-3 text-[15px] leading-snug text-ink',
        t.box,
        className,
      )}
    >
      <Icon aria-hidden className={cn('mt-px size-5 shrink-0', t.glyph)} />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? 'text-ink-2' : undefined}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
