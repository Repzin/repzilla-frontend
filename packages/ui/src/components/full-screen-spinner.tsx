import { Spinner } from './spinner';

export function FullScreenSpinner({ label }: { label?: string | undefined }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas text-muted">
      <Spinner className="size-8" {...(label ? { label } : {})} />
    </div>
  );
}
