import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

export function Card({ className, ...rest }: ComponentProps<'div'>) {
  return (
    <div
      {...rest}
      className={cn(
        'rounded-(--card-radius) bg-(--card-bg) p-(--card-pad) shadow-[inset_0_0_0_1px_var(--card-border),var(--card-shadow)] md:p-5',
        className,
      )}
    />
  );
}

export function Section({
  title,
  action,
  className,
  children,
  ...rest
}: Omit<ComponentProps<'section'>, 'title'> & { title: string; action?: React.ReactNode }) {
  return (
    <section {...rest} className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold tracking-[0.06em] text-muted uppercase">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
