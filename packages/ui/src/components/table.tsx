import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { renderAs } from '../lib/render-as';
import { Button } from './button';

export const Table = ({ className, ...rest }: ComponentProps<'table'>) => (
  <table {...rest} className={cn('w-full border-collapse bg-surface text-sm', className)} />
);
export const THead = (props: ComponentProps<'thead'>) => <thead {...props} />;
export const TBody = (props: ComponentProps<'tbody'>) => <tbody {...props} />;
export const Tr = ({ className, ...rest }: ComponentProps<'tr'>) => (
  <tr
    {...rest}
    className={cn(
      'transition-colors duration-(--dur-base) hover:bg-(--table-row-bg-hover)',
      className,
    )}
  />
);
export const Th = ({ className, ...rest }: ComponentProps<'th'>) => (
  <th
    {...rest}
    className={cn(
      'bg-surface-2 px-4 py-3 text-left text-xs font-semibold tracking-[0.04em] text-(--table-head-label) uppercase shadow-[inset_0_-1px_0_var(--table-separator)]',
      className,
    )}
  />
);
export function Td({
  link,
  className,
  children,
  ...rest
}: ComponentProps<'td'> & {
  /** Optional bare link element: makes the cell content a link to the row's page. */
  link?: ReactNode;
}) {
  return (
    <td
      {...rest}
      className={cn(
        'px-4 py-3 align-middle shadow-[inset_0_-1px_0_var(--table-separator)]',
        className,
      )}
    >
      {link ? renderAs(link, 'font-medium text-ink hover:underline', children) : children}
    </td>
  );
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  labels,
  className,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  labels: { previous: string; next: string; summary: (page: number, pageCount: number) => string };
  className?: string | undefined;
}) {
  return (
    <nav
      aria-label="Pagination"
      className={cn('flex items-center justify-between gap-3', className)}
    >
      <Button variant="tonal" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        {labels.previous}
      </Button>
      <span className="text-sm text-muted tabular-nums">{labels.summary(page, pageCount)}</span>
      <Button
        variant="tonal"
        size="sm"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        {labels.next}
      </Button>
    </nav>
  );
}
