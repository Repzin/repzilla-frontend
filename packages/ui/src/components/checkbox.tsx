import { useId, type ComponentProps, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../lib/cn';

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  label: ReactNode;
  description?: ReactNode;
}

const box =
  'relative mt-0.5 grid size-5 shrink-0 appearance-none place-content-center rounded-inner shadow-[inset_0_0_0_2px_var(--line-strong)] transition-colors duration-(--dur-base) checked:bg-ink checked:shadow-none disabled:opacity-50';

export function Checkbox({ label, description, id, className, ...rest }: CheckboxProps) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <label
      htmlFor={inputId}
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-control px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-strong)] transition-colors duration-(--dur-base) hover:bg-surface-2',
        'has-checked:bg-accent-soft has-checked:shadow-[inset_0_0_0_2px_var(--ink)]',
        className,
      )}
    >
      <span className="relative inline-flex">
        <input {...rest} id={inputId} type="checkbox" className={box} />
        <Check
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 text-canvas opacity-0 [input:checked+&]:opacity-100"
        />
      </span>
      <span className="flex flex-col">
        <span className="text-base font-medium">{label}</span>
        {description ? <span className="text-[13px] text-muted">{description}</span> : null}
      </span>
    </label>
  );
}
