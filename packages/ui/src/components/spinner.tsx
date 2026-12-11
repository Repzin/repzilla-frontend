import { LoaderCircle } from 'lucide-react';
import { cn } from '../lib/cn';
import { VisuallyHidden } from './visually-hidden';

export function Spinner({ label = 'Loading…', className }: { label?: string; className?: string }) {
  return (
    <span role="status" className="inline-flex">
      <LoaderCircle aria-hidden className={cn('size-5 animate-spin', className)} />
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  );
}
