import { useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import type { VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn';
import { buttonVariants } from './button-variants';
import { Spinner } from './spinner';

export interface ButtonProps
  extends
    Omit<ComponentProps<'button'>, 'children' | 'onClick'>,
    Omit<VariantProps<typeof buttonVariants>, 'block'> {
  children?: ReactNode;
  block?: boolean | undefined;
  loading?: boolean | undefined;
  asChild?: boolean | undefined;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  /** Returning the action's promise keeps the button busy until it settles. */
  onClick?: ComponentProps<'button'>['onClick'];
}

export function Button({
  variant,
  size,
  block,
  loading = false,
  asChild = false,
  leadingIcon,
  trailingIcon,
  className,
  children,
  disabled,
  onClick,
  type = 'button',
  ...rest
}: ButtonProps) {
  const [waiting, setWaiting] = useState(false);
  const running = useRef(false);
  const busy = loading || waiting;
  const Comp = asChild ? Slot : 'button';
  const inactive = Boolean(disabled) || busy;
  const click = async (event: MouseEvent<HTMLButtonElement>) => {
    if (inactive || running.current) {
      event.preventDefault();
      return;
    }
    const result: unknown = onClick?.(event);
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      running.current = true;
      setWaiting(true);
      try {
        await result;
      } finally {
        running.current = false;
        setWaiting(false);
      }
    }
  };
  const label = asChild ? (
    <Slottable>{children}</Slottable>
  ) : (
    <span className={cn('inline-flex items-center gap-2', busy && 'opacity-0')}>{children}</span>
  );

  return (
    <Comp
      {...(asChild ? { 'aria-disabled': inactive || undefined } : { type, disabled: inactive })}
      aria-busy={busy || undefined}
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...rest}
      onClick={click}
    >
      {leadingIcon}
      {label}
      {trailingIcon}
      {busy ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner className="size-[18px]" />
        </span>
      ) : null}
    </Comp>
  );
}
