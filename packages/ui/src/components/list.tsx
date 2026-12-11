import type { ComponentProps, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../lib/cn';
import { renderAs } from '../lib/render-as';

export function ListGroup({ className, ...rest }: ComponentProps<'ul'>) {
  return (
    <ul
      {...rest}
      className={cn(
        'overflow-hidden rounded-(--card-radius) bg-(--card-bg) shadow-[inset_0_0_0_1px_var(--card-border),var(--card-shadow)]',
        className,
      )}
    />
  );
}

export interface ListRowProps extends Omit<ComponentProps<'li'>, 'title' | 'onClick'> {
  leading?: ReactNode;
  title: ReactNode;
  /** For `asChild`: a bare link element, e.g. <NavLink to="/x" />. */
  link?: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  /** Makes the row a button. */
  onPress?: (() => void) | undefined;
}

const rowClass =
  'flex min-h-(--list-row-h) w-full items-center gap-3 px-4 py-2.5 text-left text-ink transition-colors duration-(--dur-base)';

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  link,
  onPress,
  className,
  ...rest
}: ListRowProps) {
  const interactive = Boolean(link) || Boolean(onPress);
  const body = (
    <>
      {leading ? <span className="shrink-0 text-ink-2 [&_svg]:size-[22px]">{leading}</span> : null}
      <span className="min-w-0 flex-1">
        <span className="block text-base font-medium">{title}</span>
        {subtitle ? <span className="block text-[13px] text-muted">{subtitle}</span> : null}
      </span>
      {trailing ? <span className="shrink-0 text-[15px] text-ink-2">{trailing}</span> : null}
      {interactive ? (
        <ChevronRight aria-hidden className="size-[18px] shrink-0 text-faint" />
      ) : null}
    </>
  );

  return (
    <li
      {...rest}
      className={cn(
        'relative [&:not(:first-child)]:before:absolute [&:not(:first-child)]:before:top-0 [&:not(:first-child)]:before:right-0 [&:not(:first-child)]:before:left-(--list-inset) [&:not(:first-child)]:before:h-px [&:not(:first-child)]:before:bg-(--list-separator) [&:not(:first-child)]:before:content-[""]',
        className,
      )}
    >
      {link ? (
        renderAs(link, cn(rowClass, 'hover:bg-(--list-row-bg-hover)'), body)
      ) : onPress ? (
        <button
          type="button"
          onClick={onPress}
          className={cn(rowClass, 'hover:bg-(--list-row-bg-hover)')}
        >
          {body}
        </button>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  );
}

export function DescriptionList({ className, ...rest }: ComponentProps<'dl'>) {
  return (
    <dl
      {...rest}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-x-4 gap-y-2 text-[15px]',
        className,
      )}
    />
  );
}
export const DescriptionTerm = ({ className, ...rest }: ComponentProps<'dt'>) => (
  <dt {...rest} className={cn('text-muted', className)} />
);
export const DescriptionDetail = ({ className, ...rest }: ComponentProps<'dd'>) => (
  <dd {...rest} className={cn('m-0 font-medium text-ink', className)} />
);
