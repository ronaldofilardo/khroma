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

function getToastIcon(type: ToastType): string {
  if (type === 'success') return '✓';
  if (type === 'error') return '✕';
  if (type === 'warning') return '⚠';
  return 'ℹ';
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <aside
      aria-live="polite"
      aria-label="Notificações do sistema"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full px-3"
    >
      {toasts.map((toastRecord) => (
        <div
          key={toastRecord.id}
          className={`pointer-events-auto flex items-start justify-between gap-3 rounded-lg border p-3.5 shadow-lg text-xs transition-all animate-in fade-in slide-in-from-bottom-2 ${getToastStyles(
            toastRecord.type,
          )}`}
        >
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">{getToastIcon(toastRecord.type)}</span>
            <span className="font-medium leading-relaxed">{toastRecord.message}</span>
          </div>

          <button
            type="button"
            aria-label="Fechar notificação"
            onClick={() => dismissToast(toastRecord.id)}
            className="text-sm opacity-60 hover:opacity-100 transition-opacity p-0.5"
          >
            ✕
          </button>
        </div>
      ))}
    </aside>
  );
}
