export const inputShell = [
  'flex h-(--input-h) items-center gap-3 rounded-(--input-radius) bg-(--input-bg) px-3.5 text-muted',
  'shadow-[inset_0_0_0_1px_var(--input-border),inset_0_2px_3px_rgba(0,0,0,0.06)] transition-shadow duration-(--dur-base)',
  'hover:shadow-[inset_0_0_0_1px_var(--input-border-focus),inset_0_2px_3px_rgba(0,0,0,0.06)]',
  'focus-within:shadow-[inset_0_0_0_2px_var(--input-border-focus),var(--focus-ring)]',
  '[&_svg]:size-5 [&_svg]:shrink-0',
].join(' ');

export const inputShellError =
  'shadow-[inset_0_0_0_2px_var(--danger)] hover:shadow-[inset_0_0_0_2px_var(--danger)]';
export const inputShellReadOnly =
  'bg-(--input-readonly-bg) shadow-[inset_0_0_0_1px_var(--line)] hover:shadow-[inset_0_0_0_1px_var(--line)] focus-within:shadow-[var(--focus-ring)]';

export const inputElement =
  'min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-0 placeholder:text-(--input-placeholder) focus-visible:shadow-none disabled:opacity-50';
