import type { ComponentProps } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { cn } from '../lib/cn';

export function Label({ className, ...rest }: ComponentProps<'label'>) {
  return <label {...rest} className={cn('text-sm font-medium text-(--input-label)', className)} />;
}

export function FieldHint({
  tone = 'default',
  className,
  children,
  ...rest
}: ComponentProps<'p'> & { tone?: 'default' | 'ok' }) {
  return (
    <p
      {...rest}
      className={cn(
        'flex items-center gap-1.5 text-[13px] leading-snug',
        tone === 'ok' ? 'text-success' : 'text-muted',
        className,
      )}
    >
      {tone === 'ok' ? <CircleCheck aria-hidden className="size-[15px] shrink-0" /> : null}
      {children}
    </p>
  );
}

export function FieldError({ className, children, ...rest }: ComponentProps<'p'>) {
  return (
    <p
      role="alert"
      {...rest}
      className={cn('flex items-center gap-1.5 text-[13px] leading-snug text-danger', className)}
    >
      <CircleAlert aria-hidden className="size-[15px] shrink-0" />
      {children}
    </p>
  );
}
