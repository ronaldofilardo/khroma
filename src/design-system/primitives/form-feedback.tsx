import clsx from 'clsx';

type FormFeedbackProps = {
  readonly ok: boolean;
  readonly message: string;
};

/**
 * Mensagem inline de sucesso/erro de formulário (F6).
 * Feedback visual obrigatório em toda ação; sem diálogos nativos (R-29).
 */
export function FormFeedback({ ok, message }: FormFeedbackProps) {
  if (message.length === 0) return null;

  return (
    <p
      role={ok ? 'status' : 'alert'}
      aria-live={ok ? 'polite' : 'assertive'}
      className={clsx(
        'rounded-[var(--radius-md)] border px-[var(--space-3)] py-[var(--space-2)] text-sm',
        ok
          ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
          : 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
      )}
    >
      {message}
    </p>
  );
}

type FieldErrorProps = {
  readonly message?: string;
};

/** Erro de campo associado ao input (rótulo + aria-invalid). */
export function FieldError({ message }: FieldErrorProps) {
  if (message === undefined || message.length === 0) return null;

  return (
    <p role="alert" className="mt-1 min-h-[1lh] text-xs text-[var(--status-danger-text)]">
      {message}
    </p>
  );
}
