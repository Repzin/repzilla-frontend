import { LK_PREFIX } from '@repzin/lib';
import { TextField, type TextFieldProps } from './text-field';

export type PhoneFieldProps = Omit<TextFieldProps, 'startAdornment' | 'type' | 'inputMode'>;

/** Value is the LOCAL number. Convert with `lkLocalToE164` at submit. */
export function PhoneField(props: PhoneFieldProps) {
  return (
    <TextField
      type="tel"
      inputMode="tel"
      autoComplete="tel-national"
      startAdornment={
        <span className="shrink-0 border-r border-line pr-3 text-base font-semibold text-ink">
          {LK_PREFIX}
        </span>
      }
      {...props}
    />
  );
}
