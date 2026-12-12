import type { ReactNode } from 'react';
import { Logo, Wordmark } from '@repzin/ui';

/** A centred card on phones; a brand panel beside the card on desktop. */
export function AuthLayout({ children, tagline }: { children: ReactNode; tagline: string }) {
  return (
    <main className="grid min-h-dvh bg-canvas text-ink md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-surface-2 p-10 md:flex">
        <div className="flex items-center gap-3">
          <Logo onDark />
          <Wordmark className="text-2xl" />
        </div>
        <p className="max-w-md font-display text-5xl leading-[1.04] font-extrabold tracking-[-0.035em]">
          {tagline}
        </p>
        <span aria-hidden />
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="flex items-center gap-2 md:hidden">
            <Logo onDark />
            <Wordmark className="text-2xl" />
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
