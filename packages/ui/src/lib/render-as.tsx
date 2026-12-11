import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { cn } from './cn';

/**
 * The `asChild` pattern where WE decide the content: the app passes a bare link element
 * (for example `<NavLink to="/x" />`) and the kit renders its own children inside it.
 */
export function renderAs(
  element: ReactNode,
  className: string,
  content: ReactNode,
  extra: Record<string, unknown> = {},
): ReactNode {
  if (!isValidElement<{ className?: string }>(element)) return null;
  return cloneElement(element as ReactElement<Record<string, unknown>>, {
    ...extra,
    className: cn(className, element.props.className),
    children: content,
  });
}
