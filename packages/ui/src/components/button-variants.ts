import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-2 rounded-(--button-radius) font-semibold whitespace-nowrap select-none',
    'transition-[background-color,color,box-shadow,transform] duration-(--dur-base) ease-out',
    'hover:-translate-y-px active:translate-y-0 active:scale-[0.97] active:duration-(--dur-fast)',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    '[&_svg]:size-[18px] [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-(--button-primary-bg) text-(--button-primary-label) hover:bg-(--button-primary-bg-hover) hover:text-(--button-primary-label-hover) hover:shadow-raised',
        secondary:
          'bg-(--button-secondary-bg) text-(--button-secondary-label) shadow-[inset_0_0_0_1px_var(--button-secondary-border)] hover:bg-(--button-secondary-bg-hover) hover:shadow-[inset_0_0_0_1px_var(--button-secondary-border-hover)]',
        tonal:
          'bg-(--button-tonal-bg) text-(--button-tonal-label) shadow-[inset_0_0_0_1px_var(--button-tonal-border)] hover:bg-(--button-tonal-bg-hover)',
        back: 'bg-(--button-tonal-bg) text-(--button-tonal-label) shadow-[inset_0_0_0_1px_var(--button-tonal-border)] hover:bg-(--button-tonal-bg-hover)',
        tonalAccent:
          'bg-(--button-tonal-bg) text-(--button-tonal-label) shadow-[inset_0_0_0_1px_var(--button-tonal-accent-border)] hover:bg-(--button-tonal-accent-bg-hover)',
        accent:
          'bg-(--button-accent-bg) text-(--button-accent-label) hover:bg-(--button-accent-bg-hover) hover:text-(--button-accent-label-hover)',
        danger: 'bg-(--button-danger-bg) text-(--button-danger-label) hover:brightness-90',
        dangerTonal:
          'bg-(--button-danger-tonal-bg) text-(--button-danger-tonal-label) hover:bg-(--button-danger-bg) hover:text-(--button-danger-label)',
        ghost:
          'bg-transparent px-3 text-(--button-ghost-label) hover:translate-y-0 hover:bg-(--button-ghost-bg-hover) hover:text-ink',
      },
      size: {
        lg: 'h-(--control-lg) px-[22px] text-base',
        md: 'h-(--control-md) px-[18px] text-[15px]',
        sm: 'h-(--control-sm) px-3.5 text-sm after:absolute after:-inset-y-1 after:inset-x-0 after:content-[""]',
      },
      block: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', block: false },
  },
);
