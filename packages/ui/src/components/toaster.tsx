import { useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { useCopyToClipboard } from '../hooks/use-copy-to-clipboard';
import { cn } from '../lib/cn';
import { Button } from './button';
import { toastDuration, useToastStore, type ToastItem } from '../stores/toast.store';

const ICONS = {
  success: { Icon: CircleCheck, className: 'text-success' },
  info: { Icon: Info, className: 'text-info' },
  warning: { Icon: TriangleAlert, className: 'text-warning' },
  error: { Icon: CircleAlert, className: 'text-danger' },
} as const;

function ToastCard({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toastDuration(item.tone));
  const { copy, copied } = useCopyToClipboard();

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => dismiss(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
    };
  }, [paused, dismiss, item.id]);

  const { Icon, className } = ICONS[item.tone];
  const pause = () => setPaused(true);
  const resume = () => setPaused(false);

  return (
    <div
      role={item.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
      className="rz-toast-enter pointer-events-auto flex items-center gap-3 rounded-control bg-toast py-2 pr-2 pl-4 text-[15px] font-medium text-on-toast shadow-overlay"
    >
      <Icon aria-hidden className={cn('size-5 shrink-0', className)} />
      <span className="min-w-0 flex-1 py-1">{item.message}</span>
      {item.reference ? (
        <Button
          type="button"
          variant="accent"
          size="sm"
          onClick={() => copy(`Reference: ${item.reference}`)}
          className="h-8 rounded-inner bg-accent px-3 text-sm font-bold text-on-accent"
        >
          {copied ? 'Copied' : 'Copy details'}
        </Button>
      ) : null}
      {item.action ? (
        <Button
          type="button"
          variant="accent"
          size="sm"
          onClick={async () => {
            await item.action?.onAction();
            dismiss(item.id);
          }}
          className="h-8 rounded-inner bg-accent px-3 text-sm font-bold text-on-accent"
        >
          {item.action.label}
        </Button>
      ) : null}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => dismiss(item.id)}
        className="inline-flex size-8 items-center justify-center rounded-inner hover:bg-black/10"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}

/** Mount once per app. Phones: above the dock. Desktop: bottom right. */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[60] flex flex-col items-center gap-2 px-4 md:inset-x-auto md:right-6 md:bottom-6 md:items-end md:px-0"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </div>
  );
}
