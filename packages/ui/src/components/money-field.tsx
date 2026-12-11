import { TextField, type TextFieldProps } from './text-field';

export type MoneyFieldProps = Omit<TextFieldProps, 'startAdornment' | 'type' | 'inputMode'>;

/** The value stays a string. Convert with `parseMoneyInput` at submit. */
export function MoneyField(props: MoneyFieldProps) {
  return (
    <TextField
      inputMode="decimal"
      autoComplete="off"
      startAdornment={
        <span className="inline-flex h-8 items-center rounded-inner bg-surface-2 px-2.5 text-[15px] font-semibold text-ink">
          LKR
        </span>
      }
      {...props}
    />
  );
}
