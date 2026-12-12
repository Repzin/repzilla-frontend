import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { renderAs } from '../lib/render-as';

/**
 * The way up from a sub page, shown above its title ("← Staff"). The label names the
 * destination, so it reads the same as a one-step breadcrumb. The app passes a bare link
 * element (for example `<Link to="/staff" />`) so the kit stays router-free.
 */
export function BackLink({ link, label }: { link: ReactNode; label: string }) {
  return renderAs(
    link,
    'group -ml-2 inline-flex h-9 w-fit items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-ink transition-colors hover:bg-(--button-tonal-bg) hover:shadow-[inset_0_0_0_1px_var(--button-tonal-border)]',
    <>
      <ArrowLeft
        aria-hidden
        className="size-4 transition-transform duration-(--dur-base) group-hover:-translate-x-0.5"
      />
      <span>{label}</span>
    </>,
    { 'aria-label': `Back to ${label}` },
  );
}
