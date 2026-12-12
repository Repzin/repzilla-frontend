import { useId, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean | undefined;
}

export interface RadioGroupProps {
  legend: string;
  name?: string | undefined;
  options: readonly RadioOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string | undefined;
}

export function RadioGroup({
  legend,
  name,
  options,
  value,
  onValueChange,
  className,
}: RadioGroupProps) {
  const generated = useId();
  const groupName = name ?? generated;
  return (
    <fieldset role="radiogroup" className={cn('flex flex-col gap-2', className)}>
      <legend className="mb-2 text-sm font-medium text-(--input-label)">{legend}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-control px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-strong)] transition-colors duration-(--dur-base) hover:bg-surface-2',
            'has-checked:bg-accent-soft has-checked:shadow-[inset_0_0_0_2px_var(--ink)]',
            'has-disabled:opacity-50',
          )}
        >
          <input
            type="radio"
            name={groupName}
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onValueChange(option.value)}
            className="mt-0.5 size-5 shrink-0 appearance-none rounded-round shadow-[inset_0_0_0_2px_var(--line-strong)] transition-shadow duration-(--dur-base) checked:shadow-[inset_0_0_0_6px_var(--ink)]"
          />
          <span className="flex flex-col">
            <span className="text-base font-medium">{option.label}</span>
            {option.description ? (
              <span className="text-[13px] text-muted">{option.description}</span>
            ) : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
