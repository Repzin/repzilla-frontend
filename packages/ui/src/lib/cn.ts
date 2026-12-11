import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { COLOR_TOKENS, RADIUS_TOKENS, SHADOW_TOKENS } from '../theme/tokens.gen';

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [...COLOR_TOKENS],
      radius: [...RADIUS_TOKENS],
      shadow: [...SHADOW_TOKENS],
    },
  },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
