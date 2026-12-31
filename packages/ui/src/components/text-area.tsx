import { useState, type ComponentProps } from 'react';
import { cn } from '../lib/cn';
import { FieldError, FieldHint, Label } from './field';
import { useFieldIds, type FieldBaseProps } from './field-props';

export interface TextAreaProps extends ComponentProps<'textarea'>, FieldBaseProps {}

export function TextArea({
  label,
  hideLabel,
  hint,
  error,
  id,
  className,
  readOnly,
  maxLength,
  onChange,
  defaultValue,
  value,
  ...rest
}: TextAreaProps) {
  const { inputId, hintId, errorId, describedBy } = useFieldIds(id, hint, error);
  const [uncontrolledLength, setLength] = useState(String(defaultValue ?? '').length);
  const length = value !== undefined ? String(value).length : uncontrolledLength;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </Label>
      <textarea
        {...rest}
        {...(value !== undefined ? { value } : { defaultValue })}
        id={inputId}
        readOnly={readOnly}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          setLength(e.currentTarget.value.length);
          onChange?.(e);
        }}
        className={cn(
          'min-h-26 w-full resize-y rounded-(--input-radius) bg-(--input-bg) px-3.5 py-3 text-base leading-normal text-ink',
          'shadow-[inset_0_0_0_1px_var(--input-border),inset_0_2px_3px_rgba(0,0,0,0.06)] outline-0 transition-shadow duration-(--dur-base)',
          'placeholder:text-(--input-placeholder) hover:shadow-[inset_0_0_0_1px_var(--input-border-focus),inset_0_2px_3px_rgba(0,0,0,0.06)]',
          'focus-visible:shadow-[inset_0_0_0_2px_var(--input-border-focus),var(--focus-ring)]',
          error && 'shadow-[inset_0_0_0_2px_var(--danger)]',
          readOnly && 'bg-(--input-readonly-bg) shadow-[inset_0_0_0_1px_var(--line)]',
          className,
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {hint && !error ? <FieldHint id={hintId}>{hint}</FieldHint> : null}
          {error ? <FieldError id={errorId}>{error}</FieldError> : null}
        </div>
        {maxLength ? (
          <span className="text-[13px] text-muted tabular-nums" aria-hidden>
            {length}/{maxLength}
          </span>
        ) : null}
      </div>
    </div>
  );
}
