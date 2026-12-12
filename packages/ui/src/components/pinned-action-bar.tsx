import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/** Content scrolls under it. A scroll-edge fade replaces the hard divider. */
export function PinnedActionBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        'rz-material sticky bottom-0 z-30 flex flex-col gap-3 bg-material-bar px-5 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-xl backdrop-saturate-150',
        "before:pointer-events-none before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-gradient-to-b before:from-transparent before:to-canvas before:opacity-90 before:content-['']",
        className,
      )}
    >
      {children}
    </div>
  );
}
