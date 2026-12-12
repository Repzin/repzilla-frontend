import { cn } from '../lib/cn';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

/** Single-choice filter chips. Each chip is a toggle button. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onValueChange,
  className,
}: {
  label: string;
  options: readonly ChipOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  className?: string | undefined;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex flex-wrap items-center gap-2', className)}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onValueChange(option.value)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-(--chip-radius) px-3.5 text-sm font-medium text-ink shadow-[inset_0_0_0_1px_var(--line-strong)] transition-colors duration-(--dur-base) hover:bg-surface-2',
              on &&
                'bg-(--nav-bg-active) font-semibold text-(--nav-label-active) shadow-none hover:bg-(--nav-bg-active)',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
