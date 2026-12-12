import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export function Hero({
  label,
  icon,
  split,
  cta,
  children,
  className,
}: {
  label?: string | undefined;
  icon?: ReactNode;
  /** An optional pill with two dotted facts, e.g. "Active · 12" and "Pending · 3". */
  split?: ReactNode;
  cta?: ReactNode;
  children?: ReactNode;
  className?: string | undefined;
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-3 rounded-(--hero-radius) bg-(--hero-bg) p-5 text-(--hero-label) shadow-[inset_0_0_0_1px_var(--hero-edge)]',
        className,
      )}
    >
      {label ? (
        <div className="flex items-center gap-2 text-[15px] font-medium">
          {icon ? (
            <span className="inline-flex size-7 items-center justify-center rounded-inner bg-hero-pill [&_svg]:size-4">
              {icon}
            </span>
          ) : null}
          {label}
        </div>
      ) : null}
      {children}
      {split ? (
        <div className="flex flex-wrap justify-between gap-3 rounded-control bg-hero-pill px-3 py-2.5 text-sm">
          {split}
        </div>
      ) : null}
      {cta ? (
        <div className="[&_button]:bg-hero-cta [&_button]:text-on-hero-cta [&_a]:bg-hero-cta [&_a]:text-on-hero-cta">
          {cta}
        </div>
      ) : null}
    </section>
  );
}
