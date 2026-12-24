import { createStore } from '@repzin/lib';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
  action?: { label: string; onAction: () => void | Promise<unknown> } | undefined;
  /** Trace id. "Copy details" copies only this. */
  reference?: string | undefined;
}

export interface ToastOptions {
  action?: { label: string; onAction: () => void | Promise<unknown> } | undefined;
  reference?: string | undefined;
}

export const MAX_VISIBLE_TOASTS = 3;
export const toastDuration = (tone: ToastTone): number =>
  tone === 'warning' || tone === 'error' ? 8000 : 5000;

let counter = 0;

export const useToastStore = createStore(
  'toast',
  { toasts: [] as ToastItem[] },
  (set) => ({
    push: (tone: ToastTone, message: string, options: ToastOptions = {}): string => {
      const id = `toast-${++counter}`;
      set((s) => ({
        toasts: [...s.toasts, { id, tone, message, ...options }].slice(-MAX_VISIBLE_TOASTS),
      }));
      return id;
    },
    dismiss: (id: string) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  }),
  { resetOnSignOut: true },
);

const push = (tone: ToastTone) => (message: string, options?: ToastOptions) =>
  useToastStore.getState().push(tone, message, options);

export const toast = {
  success: push('success'),
  info: push('info'),
  warning: push('warning'),
  error: push('error'),
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
};
