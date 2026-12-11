import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';

/** Wrap each app once. Makes `motion` honour the OS "reduce motion" setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
