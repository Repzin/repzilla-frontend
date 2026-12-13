import type { ComponentProps, ReactNode } from 'react';
import { Check, Copy, Inbox, RotateCw, TriangleAlert } from 'lucide-react';
import { useCopyToClipboard } from '../hooks/use-copy-to-clipboard';
import { cn } from '../lib/cn';
import { Button } from './button';

export function EmptyState({
  icon = <Inbox />,
  title,
  description,
  action,
  className,
  headingLevel: Heading = 'h3',
}: {
  icon?: ReactNode;
  title: string;
  description?: string | undefined;
  action?: ReactNode;
  className?: string | undefined;
  /** Use 'h1' when the empty state is the whole page (for example a 404). */
  headingLevel?: 'h1' | 'h2' | 'h3';
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-6 py-8 text-center', className)}>
      <span className="inline-flex size-14 items-center justify-center rounded-card bg-surface-2 text-muted [&_svg]:size-[26px]">
        {icon}
      </span>
      <Heading className="mt-1 text-[17px] font-semibold">{title}</Heading>
      {description ? <p className="max-w-75 text-[15px] text-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  reference,
  onRetry,
  retryLabel = 'Try again',
  className,
}: {
  title: string;
  message: string;
  /** Trace id. Shown with a Copy details button. */
  reference?: string | undefined;
  onRetry?: (() => void) | undefined;
  retryLabel?: string;
  className?: string | undefined;
}) {
  const { copy, copied } = useCopyToClipboard();
  return (
    <div
      role="alert"
      className={cn('flex flex-col items-center gap-2 px-6 py-8 text-center', className)}
    >
      <span className="inline-flex size-14 items-center justify-center rounded-card bg-danger-soft text-danger">
        <TriangleAlert aria-hidden className="size-[26px]" />
      </span>
      <h3 className="mt-1 text-[17px] font-semibold">{title}</h3>
      <p className="max-w-75 text-[15px] text-muted">{message}</p>
      {reference ? <p className="font-mono text-xs text-muted">Reference: {reference}</p> : null}
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {onRetry ? (
          <Button variant="tonal" onClick={onRetry} leadingIcon={<RotateCw aria-hidden />}>
            {retryLabel}
          </Button>
        ) : null}
        {reference ? (
          <Button
            variant="secondary"
            onClick={() => void copy(`Reference: ${reference}`)}
            leadingIcon={copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          >
            {copied ? 'Copied' : 'Copy details'}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function Skeleton({ className, ...rest }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      {...rest}
      className={cn('rz-skeleton rounded-inner bg-surface-3', className)}
    />
  );
}
