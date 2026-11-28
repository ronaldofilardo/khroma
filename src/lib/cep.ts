import { z } from 'zod';

/** Remove tudo que não for dígito do CEP. */
export function normalizeCep(value: string): string {
  return value.replace(/\D/g, '').slice(0, 8);
}

/** Aplica máscara progressiva 00000-000 para CEP. */
export function formatCep(value: string): string {
  const digits = normalizeCep(value);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

/** Schema Zod canônico para CEP (8 dígitos numéricos). */
export const cepSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 8, {
    message: 'CEP deve conter exatamente 8 dígitos.',
  });
