import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { FieldError, FieldHint, Label } from './field';
import { useFieldIds, type FieldBaseProps } from './field-props';
import { inputElement, inputShell, inputShellError, inputShellReadOnly } from './field-styles';

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'size'>, FieldBaseProps {
  leadingIcon?: ReactNode;
  /** Content inside the box, before the input (used by PhoneField and MoneyField). */
  startAdornment?: ReactNode;
  wrapperClassName?: string | undefined;
}

/** `ref` goes to the real <input>, so React Hook Form can focus it. */
export function TextField({
  label,
  hideLabel,
  hint,
  error,
  leadingIcon,
  startAdornment,
  wrapperClassName,
  id,
  className,
  readOnly,
  ...rest
}: TextFieldProps) {
  const { inputId, hintId, errorId, describedBy } = useFieldIds(id, hint, error);

  return (
    <div className={cn('flex flex-col gap-2', wrapperClassName)}>
      <Label htmlFor={inputId} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </Label>
      <div className={cn(inputShell, error && inputShellError, readOnly && inputShellReadOnly)}>
        {leadingIcon}
        {startAdornment}
        <input
          {...rest}
          id={inputId}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputElement, className)}
        />
      </div>
      {hint && !error ? <FieldHint id={hintId}>{hint}</FieldHint> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}
