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
      aria-live="polite"
      className={clsx(
        'rounded-[var(--radius-md)] border px-[var(--space-3)] py-[var(--space-2)] text-sm',
        ok
          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
          : 'border-red-300 bg-red-50 text-red-800',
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
    <p role="alert" className="mt-1 text-xs text-red-700">
      {message}
    </p>
  );
}
