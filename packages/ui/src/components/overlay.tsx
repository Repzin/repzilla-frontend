import { useRef, type ReactNode } from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useIsDesktop } from '../hooks/use-media-query';
import { cn } from '../lib/cn';
import { Button } from './button';
import { VisuallyHidden } from './visually-hidden';

export interface OverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Required: Radix and screen readers need a title. */
  title: string;
  hideTitle?: boolean | undefined;
  description?: string | undefined;
  /** When false, Esc, the scrim and the close button do nothing (used while a request is pending). */
  dismissible?: boolean | undefined;
  closeLabel?: string | undefined;
  children?: ReactNode;
  className?: string | undefined;
}

function Header({
  title,
  hideTitle,
  description,
  dismissible,
  closeLabel,
}: Pick<OverlayProps, 'title' | 'hideTitle' | 'description' | 'dismissible' | 'closeLabel'>) {
  const heading = (
    <RadixDialog.Title className="m-0 text-[22px] leading-tight font-bold tracking-[-0.016em]">
      {title}
    </RadixDialog.Title>
  );
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        {hideTitle ? <VisuallyHidden>{heading}</VisuallyHidden> : heading}
        {description ? (
          <RadixDialog.Description className="mt-1 text-[15px] text-muted">
            {description}
          </RadixDialog.Description>
        ) : null}
      </div>
      {dismissible !== false ? (
        <RadixDialog.Close
          aria-label={closeLabel ?? 'Close'}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-round bg-(--button-tonal-bg) text-ink hover:bg-(--button-tonal-bg-hover)"
        >
          <X aria-hidden className="size-5" />
        </RadixDialog.Close>
      ) : null}
    </div>
  );
}

function Shell({
  open,
  onOpenChange,
  dismissible,
  description,
  children,
  contentClassName,
}: Pick<OverlayProps, 'open' | 'onOpenChange' | 'dismissible' | 'description'> & {
  children: ReactNode;
  contentClassName: string;
}) {
  const block = dismissible === false;
  // Radix only returns focus to its own <Trigger>. Ours opens from any button, so remember it.
  const returnFocusTo = useRef<HTMLElement | null>(null);
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => (block ? undefined : onOpenChange(next))}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="rz-scrim fixed inset-0 z-50 bg-(--overlay-scrim)" />
        <RadixDialog.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={() => {
            returnFocusTo.current = document.activeElement as HTMLElement | null;
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            returnFocusTo.current?.focus();
          }}
          onEscapeKeyDown={(e) => block && e.preventDefault()}
          onInteractOutside={(e) => block && e.preventDefault()}
          className={contentClassName}
        >
          {children}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export function Dialog(props: OverlayProps) {
  const { title, hideTitle, description, dismissible, closeLabel, children, className, ...root } =
    props;
  return (
    <Shell
      {...root}
      dismissible={dismissible}
      description={description}
      contentClassName={cn(
        'rz-dialog fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-130 flex-col gap-4 overflow-y-auto rounded-(--dialog-radius) bg-(--dialog-bg) p-6 shadow-[var(--shadow-3),inset_0_0_0_1px_var(--line)] [transform:translate(-50%,-50%)]',
        className,
      )}
    >
      <Header
        title={title}
        hideTitle={hideTitle}
        description={description}
        dismissible={dismissible}
        closeLabel={closeLabel}
      />
      {children}
    </Shell>
  );
}

export function Sheet(props: OverlayProps) {
  const { title, hideTitle, description, dismissible, closeLabel, children, className, ...root } =
    props;
  return (
    <Shell
      {...root}
      dismissible={dismissible}
      description={description}
      contentClassName={cn(
        'rz-sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] max-w-130 flex-col gap-4 overflow-y-auto rounded-t-(--sheet-radius) bg-(--sheet-bg) px-5 pt-2 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-overlay',
        className,
      )}
    >
      <div aria-hidden className="mx-auto h-[5px] w-9 shrink-0 rounded-round bg-line-strong" />
      <Header
        title={title}
        hideTitle={hideTitle}
        description={description}
        dismissible={dismissible}
        closeLabel={closeLabel}
      />
      {children}
    </Shell>
  );
}

/** A bottom sheet on phones, a centred dialog from 768px up. */
export function Modal(props: OverlayProps) {
  const desktop = useIsDesktop();
  return desktop ? <Dialog {...props} /> : <Sheet {...props} />;
}

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | undefined;
  confirmLabel: string;
  cancelLabel?: string | undefined;
  tone?: 'default' | 'danger' | undefined;
  /** Disables both buttons and blocks closing while the request runs. */
  pending?: boolean | undefined;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  pending = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      dismissible={!pending}
    >
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="tonal" disabled={pending} onClick={() => onOpenChange(false)}>
          {cancelLabel}
        </Button>
        <Button
          variant={tone === 'danger' ? 'danger' : 'primary'}
          loading={pending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
