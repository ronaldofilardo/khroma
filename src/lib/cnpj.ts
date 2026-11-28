/**
 * CNPJ: normalização, máscara de digitação e validação matemática (C-02, Q-14).
 * Obrigatório para Gestor e Integrador. A validação dos dígitos verificadores
 * segue o algoritmo oficial da Receita Federal (módulo 11, pesos 5..2 e 6..2).
 * Criptografia em repouso e hash anti-duplicidade vivem em `lib/encrypt.ts`.
 */

import { z } from 'zod';

const CNPJ_LENGTH = 14;
const WEIGHTS_FIRST_DIGIT = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;
const WEIGHTS_SECOND_DIGIT = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;

/** Remove máscara e qualquer caractere não numérico. */
export function normalizeCnpj(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Máscara progressiva de digitação (00.000.000/0000-00).
 * Idempotente: aceita valor já mascarado.
 */
export function formatCnpj(value: string): string {
  const digits = normalizeCnpj(value).slice(0, CNPJ_LENGTH);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

function checkDigit(base: string, weights: readonly number[]): number {
  let sum = 0;
  for (let index = 0; index < weights.length; index += 1) {
    sum += Number(base[index]) * (weights[index] ?? 0);
  }
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

/**
 * Valida os dois dígitos verificadores.
 * Rejeita comprimento diferente de 14 e sequências de dígito repetido
 * (ex.: 00.000.000/0000-00), que satisfariam o módulo 11 por acaso.
 */
export function isValidCnpj(value: string): boolean {
  const digits = normalizeCnpj(value);
  if (digits.length !== CNPJ_LENGTH) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;

  const base = digits.slice(0, 12);
  const firstDigit = checkDigit(base, WEIGHTS_FIRST_DIGIT);
  if (firstDigit !== Number(digits[12])) return false;

  const secondDigit = checkDigit(`${base}${firstDigit}`, WEIGHTS_SECOND_DIGIT);
  return secondDigit === Number(digits[13]);
}

/**
 * Schema Zod canônico de CNPJ (C-01, C-02, Q-14): obrigatório, normalizado
 * para 14 dígitos e com dígitos verificadores conferidos. Compartilhado por
 * todos os módulos que recebem CNPJ (hierarquia, catálogo do SUPORTE etc.).
 */
export const cnpjSchema = z
  .string()
  .trim()
  .min(1, 'CNPJ é obrigatório.')
  .transform(normalizeCnpj)
  .refine((digits) => digits.length === CNPJ_LENGTH, 'CNPJ deve conter 14 dígitos.')
  .refine((digits) => isValidCnpj(digits), 'CNPJ inválido: dígitos verificadores não conferem.');
