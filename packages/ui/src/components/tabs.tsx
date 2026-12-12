import type { ReactNode } from 'react';
import { LayoutGroup } from 'motion/react';
import * as m from 'motion/react-m';
import { cn } from '../lib/cn';
import { renderAs } from '../lib/render-as';

export interface TabItem {
  key: string;
  label: string;
  count?: number | undefined;
  /** A bare link element, e.g. <NavLink to="?status=active" />. Tab state lives in the URL. */
  link: ReactNode;
}

export function UnderlineTabs({
  label,
  groupId,
  tabs,
  value,
  className,
}: {
  label: string;
  /** Scopes the sliding indicator so two tab bars on one page don't share it. */
  groupId: string;
  tabs: readonly TabItem[];
  value: string;
  className?: string | undefined;
}) {
  return (
    <LayoutGroup id={groupId}>
      <nav
        aria-label={label}
        className={cn('overflow-x-auto shadow-[inset_0_-1px_0_var(--line)]', className)}
      >
        <ul className="flex gap-1">
          {tabs.map((tab) => {
            const active = tab.key === value;
            return (
              <li key={tab.key} className="relative shrink-0">
                {renderAs(
                  tab.link,
                  cn(
                    'inline-flex h-11 items-center gap-1.5 px-3 text-[15px] font-medium text-(--tab-label) transition-colors duration-(--dur-base) hover:text-(--tab-label-active)',
                    active && 'font-semibold text-(--tab-label-active)',
                  ),
                  <>
                    {tab.label}
                    {tab.count !== undefined ? (
                      <span className="rounded-badge bg-(--tab-count-bg) px-1.75 py-px text-xs font-bold text-(--tab-count-label) tabular-nums">
                        {tab.count}
                      </span>
                    ) : null}
                  </>,
                  active ? { 'aria-current': 'page' } : {},
                )}
                {active ? (
                  <m.span
                    layoutId="tab-indicator"
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-(--tab-indicator)"
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>
    </LayoutGroup>
  );
}
