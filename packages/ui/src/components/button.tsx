import type { ComponentProps, ReactNode } from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import type { VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn';
import { buttonVariants } from './button-variants';
import { Spinner } from './spinner';

export interface ButtonProps
  extends
    Omit<ComponentProps<'button'>, 'children'>,
    Omit<VariantProps<typeof buttonVariants>, 'block'> {
  children?: ReactNode;
  block?: boolean | undefined;
  loading?: boolean | undefined;
  asChild?: boolean | undefined;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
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
  type = 'button',
  ...rest
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  const inactive = Boolean(disabled) || loading;
  const label = asChild ? (
    <Slottable>{children}</Slottable>
  ) : (
    <span className={cn('inline-flex items-center gap-2', loading && 'invisible')}>{children}</span>
  );

  return (
    <Comp
      {...(asChild ? { 'aria-disabled': inactive || undefined } : { type, disabled: inactive })}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...rest}
    >
      {leadingIcon}
      {label}
      {trailingIcon}
      {loading ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner className="size-[18px]" />
        </span>
      ) : null}
    </Comp>
  );
}
