'use client';

import { useToast, type ToastType } from './toast-context';

function getToastStyles(type: ToastType): string {
  if (type === 'success') {
    return 'border-[var(--status-active-border)] bg-[var(--surface-overlay)] text-[var(--status-active-text)]';
  }
  if (type === 'error') {
    return 'border-[var(--status-danger-border)] bg-[var(--surface-overlay)] text-[var(--status-danger-text)]';
  }
  if (type === 'warning') {
    return 'border-[var(--status-pending-border)] bg-[var(--surface-overlay)] text-[var(--status-pending-text)]';
  }
  return 'border-[var(--status-info-border)] bg-[var(--surface-overlay)] text-[var(--status-info-text)]';
}

function ToastIcon({ type }: { readonly type: ToastType }) {
  const path =
    type === 'success'
      ? 'M5 13l4 4L19 7'
      : type === 'error'
        ? 'M6 18L18 6M6 6l12 12'
        : type === 'warning'
          ? 'M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z'
          : 'M12 16v-4m0-4h.01M12 22a10 10 0 100-20 10 10 0 000 20z';

  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <aside
      aria-live="polite"
      aria-label="Notificações do sistema"
      className="fixed bottom-4 left-3 right-3 z-50 flex flex-col gap-2 pointer-events-none sm:left-auto sm:right-5 sm:bottom-5 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toastRecord) => (
        <div
          key={toastRecord.id}
          role={toastRecord.type === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto flex items-start justify-between gap-3 rounded-[var(--radius-md)] border p-3.5 text-xs transition-opacity ${getToastStyles(
            toastRecord.type,
          )}`}
        >
          <div className="flex items-center gap-2">
            <ToastIcon type={toastRecord.type} />
            <span className="font-medium leading-relaxed">{toastRecord.message}</span>
          </div>

          <button
            type="button"
            aria-label="Fechar notificação"
            onClick={() => dismissToast(toastRecord.id)}
            className="inline-flex min-h-6 min-w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] opacity-75 transition-opacity hover:opacity-100"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
    </aside>
  );
}
