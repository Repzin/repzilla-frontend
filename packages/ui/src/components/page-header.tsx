import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export function PageHeader({
  title,
  dim,
  eyebrow,
  actions,
  className,
}: {
  title: string;
  /** The second, muted half of the heavy two-tone headline. */
  dim?: string | undefined;
  eyebrow?: string | undefined;
  actions?: ReactNode;
  className?: string | undefined;
}) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-xs font-semibold tracking-[0.06em] text-muted uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em] md:text-[40px] md:leading-[1.04] md:tracking-[-0.035em]">
          {title}
          {dim ? <span className="text-muted"> {dim}</span> : null}
        </h1>
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}
