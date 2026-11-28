/**
 * Leitura de campos opcionais do FormData das server actions (F6).
 * Valor vazio ou ausente vira `undefined`; texto é aparado.
 */

export function parseOptionalFormString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  if (value === null) return undefined;
  const str = String(value).trim();
  return str.length > 0 ? str : undefined;
}
