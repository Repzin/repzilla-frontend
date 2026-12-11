import { Check } from 'lucide-react';
import { cn } from '../lib/cn';

export interface StepperProps {
  steps: readonly string[];
  /** 1-based. */
  current: number;
  onStepClick?: ((step: number) => void) | undefined;
  /** Words for the phone label, e.g. (n, total) => `Step ${n} of ${total}`. */
  stepLabel?: ((current: number, total: number) => string) | undefined;
  className?: string | undefined;
}

export function Stepper({ steps, current, onStepClick, stepLabel, className }: StepperProps) {
  const total = steps.length;
  const label = stepLabel ? stepLabel(current, total) : `Step ${current} of ${total}`;
  return (
    <div className={className}>
      <div className="md:hidden">
        <p className="mb-2 text-sm font-medium text-ink-2">{label}</p>
        <div className="flex gap-1" aria-hidden>
          {steps.map((name, i) => (
            <span
              key={name}
              className={cn(
                'h-1 flex-1 rounded-round bg-(--chart-track)',
                i + 1 < current && 'bg-ink',
                i + 1 === current && 'bg-(--progress-fill)',
              )}
            />
          ))}
        </div>
      </div>
      <ol className="hidden flex-col gap-1 md:flex">
        {steps.map((name, i) => {
          const n = i + 1;
          const done = n < current;
          const now = n === current;
          const row = cn(
            'flex w-full items-center gap-3 rounded-control px-3 py-2 text-left text-[15px] text-muted',
            done && 'text-ink-2',
            now && 'bg-surface-2 font-semibold text-ink',
          );
          const dot = (
            <span
              className={cn(
                'inline-flex size-7 shrink-0 items-center justify-center rounded-round bg-surface-2 text-[13px] font-bold text-muted',
                done && 'bg-ink text-canvas',
                now && 'bg-accent text-on-accent',
              )}
            >
              {done ? <Check aria-hidden className="size-4" /> : n}
            </span>
          );
          return (
            <li key={name} aria-current={now ? 'step' : undefined}>
              {done && onStepClick ? (
                <button
                  type="button"
                  onClick={() => onStepClick(n)}
                  className={cn(row, 'hover:bg-surface-2')}
                >
                  {dot}
                  {name}
                </button>
              ) : (
                <div className={row}>
                  {dot}
                  {name}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
