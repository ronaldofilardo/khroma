/**
 * Tipos e helpers puros (client-safe) para estado de formulários de Server Actions.
 * Sem imports de `@/server/*` ou códigos Prisma — seguro para Client Components.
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
