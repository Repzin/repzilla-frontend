import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../lib/cn';
import { FieldError, FieldHint, Label } from './field';
import { useFieldIds, type FieldBaseProps } from './field-props';
import { inputShell, inputShellError } from './field-styles';

export interface SelectProps extends ComponentProps<'select'>, FieldBaseProps {}

/** A styled native <select>: keyboard, forms and mobile pickers come for free. */
export function Select({
  label,
  hideLabel,
  hint,
  error,
  id,
  className,
  children,
  ...rest
}: SelectProps) {
  const { inputId, hintId, errorId, describedBy } = useFieldIds(id, hint, error);
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </Label>
      <div className={cn(inputShell, 'relative', error && inputShellError)}>
        <select
          {...rest}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'rz-select min-w-0 flex-1 appearance-none border-0 bg-transparent pr-8 text-base text-ink outline-0 focus-visible:shadow-none disabled:opacity-50',
            className,
          )}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 size-5" />
      </div>
      {hint && !error ? <FieldHint id={hintId}>{hint}</FieldHint> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}
