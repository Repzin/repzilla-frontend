import type { ComponentProps, ReactNode } from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import { cn } from '../lib/cn';

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'aria-label' | 'children'> {
  /** Required: icon-only controls need an accessible name. */
  label: string;
  children: ReactNode;
  dot?: boolean | undefined;
  asChild?: boolean | undefined;
}

export function IconButton({
  label,
  children,
  dot = false,
  asChild = false,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      {...(asChild ? {} : { type })}
      aria-label={label}
      className={cn(
        'relative inline-flex size-11 shrink-0 items-center justify-center rounded-control bg-(--button-tonal-bg) text-ink shadow-[inset_0_0_0_1px_var(--button-tonal-border),var(--shadow-1)] focus-visible:shadow-focus',
        'transition-colors duration-(--dur-base) hover:bg-(--button-tonal-bg-hover) disabled:opacity-50',
        '[&_svg]:size-5',
        className,
      )}
      {...rest}
    >
      <Slottable>{children}</Slottable>
      {dot ? (
        <span
          aria-hidden
          className="absolute top-2 right-2 size-2 rounded-round bg-danger shadow-[0_0_0_2px_var(--canvas)]"
        />
      ) : null}
    </Comp>
  );
}
