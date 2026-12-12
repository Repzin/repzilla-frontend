import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { renderAs } from '../lib/render-as';

export type StatTone = 'lime' | 'violet' | 'coral' | 'blue' | 'amber';

const CHIP: Record<StatTone, string> = {
  lime: 'text-tile-mint-ink',
  violet: 'text-tile-lilac-ink',
  coral: 'text-tile-rose-ink',
  blue: 'text-tile-sky-ink',
  amber: 'text-tile-amber-ink',
};

export interface StatTileProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: StatTone;
  /** A bare link element, e.g. <NavLink to="/x" />. Makes the tile a link. */
  link?: ReactNode;
  className?: string | undefined;
}

export function StatTile({ label, value, icon, tone = 'lime', link, className }: StatTileProps) {
  const tileClass = cn(
    'flex min-h-31 flex-col gap-2 rounded-(--card-radius) bg-(--tile-bg) p-3.5 text-(--tile-value) shadow-[inset_0_0_0_1px_var(--tile-border),var(--card-shadow)] transition-[box-shadow,transform] duration-(--dur-base)',
    link &&
      'hover:-translate-y-px hover:shadow-[inset_0_0_0_1px_var(--line-strong),var(--shadow-2)]',
    className,
  );
  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          'inline-flex size-8 items-center justify-center rounded-inner bg-(--tile-chip-bg) [&_svg]:size-[18px]',
          CHIP[tone],
        )}
      >
        {icon}
      </span>
      <span className="mt-auto font-display text-[32px] leading-none font-extrabold tracking-[-0.035em] tabular-nums">
        {value}
      </span>
      <span className="text-[13px] leading-tight font-medium text-(--tile-label)">{label}</span>
    </>
  );
  return link ? renderAs(link, tileClass, content) : <div className={tileClass}>{content}</div>;
}

export function MiniStat({
  label,
  value,
  className,
}: {
  label: string;
  value: ReactNode;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-0.5 rounded-control bg-surface-2 px-2 py-3 text-center',
        className,
      )}
    >
      <span className="font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em] tabular-nums">
        {value}
      </span>
      <span className="text-xs font-medium text-muted">{label}</span>
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  className,
}: {
  value: number;
  max?: number;
  label: string;
  className?: string | undefined;
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn('h-2.5 overflow-hidden rounded-round bg-(--chart-track)', className)}
    >
      <div className="h-full rounded-[inherit] bg-(--progress-fill)" style={{ width: `${pct}%` }} />
    </div>
  );
}
