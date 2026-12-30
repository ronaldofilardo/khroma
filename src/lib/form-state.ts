import { AppError, ValidationError } from '@/server/errors';
import { translateErrorMessage } from '@/lib/error-translator';

/**
 * Estado de formulário devolvido por Server Actions (F6).
 * `values` preserva o que o usuário digitou quando a ação falha: o React zera
 * campos não controlados após a action concluir, e os defaults atualizados
 * são reaplicados antes do reset (react.dev — Preserving form values after an Action).
 * Em sucesso, `values` é omitido e o formulário volta a ficar vazio.
 */

export type FieldErrors = Readonly<Record<string, readonly string[]>>;

export type FormState = {
  readonly ok: boolean;
  readonly message: string;
  readonly fieldErrors?: FieldErrors;
  readonly values?: Readonly<Record<string, string>>;
};

export const initialFormState: FormState = { ok: false, message: '' };

export function successFormState(message: string): FormState {
  return { ok: true, message };
}

function isSensitiveFieldName(name: string): boolean {
  const normalized = name.replace(/([a-z0-9])([A-Z])/g, '$1_$2');
  return /(?:^|[_-])(?:password|passwd|secret|token|authorization|credential|api[_-]?key)(?:$|[_-])/i
    .test(normalized);
}

/** Copia campos de texto não sensíveis para reexibir após falha. */
export function collectFormValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string' && !isSensitiveFieldName(key)) values[key] = value;
  }
  return values;
}

function toFieldErrors(details: unknown): FieldErrors | undefined {
  if (details === null || typeof details !== 'object' || Array.isArray(details)) return undefined;
  const entries = Object.entries(details as Record<string, unknown>).filter(
    (entry): entry is [string, string[]] =>
      Array.isArray(entry[1]) && entry[1].every((fieldMessage) => typeof fieldMessage === 'string'),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

/**
 * Mensagem amigável sem expor detalhe interno (R-35).
 * Erros de aplicação mantêm a mensagem canônica; o resto vira genérico.
 */
export function failureFormState(error: unknown, formData?: FormData): FormState {
  const values = formData !== undefined ? collectFormValues(formData) : undefined;

  if (error instanceof ValidationError) {
    const fieldErrors = toFieldErrors(error.details);
    return {
      ok: false,
      message: error.message,
      ...(values !== undefined ? { values } : {}),
      ...(fieldErrors !== undefined ? { fieldErrors } : {}),
    };
  }

  if (error instanceof AppError) {
    return { ok: false, message: error.message, ...(values !== undefined ? { values } : {}) };
  }

  return {
    ok: false,
    message: translateErrorMessage(error),
    ...(values !== undefined ? { values } : {}),
  };
}
