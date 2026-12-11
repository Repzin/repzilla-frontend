import { CircleAlert, CircleCheck, LoaderCircle, TriangleAlert } from 'lucide-react';
import { TextField, type TextFieldProps } from './text-field';

export type CodeStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error';

export interface CodeFieldProps extends Omit<TextFieldProps, 'error' | 'hint' | 'leadingIcon'> {
  status: CodeStatus;
  /** Words for the current status. The screen owns the copy. */
  message?: string | undefined;
  hint?: string | undefined;
}

/** A slug input with a status line. It never fetches; the screen passes `status`. */
export function CodeField({ status, message, hint, ...rest }: CodeFieldProps) {
  const failed = status === 'taken' || status === 'invalid';
  const icon =
    status === 'checking' ? (
      <LoaderCircle aria-hidden className="animate-spin text-muted" />
    ) : status === 'available' ? (
      <CircleCheck aria-hidden className="text-success" />
    ) : failed ? (
      <CircleAlert aria-hidden className="text-danger" />
    ) : status === 'error' ? (
      <TriangleAlert aria-hidden className="text-warning" />
    ) : undefined;

  return (
    <TextField
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      autoComplete="off"
      {...rest}
      error={failed ? message : undefined}
      hint={failed ? undefined : (message ?? hint)}
      data-status={status}
      leadingIcon={icon}
    />
  );
}
