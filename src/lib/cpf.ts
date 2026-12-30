import { z } from 'zod';

const CPF_LENGTH = 11;

export function normalizeCpf(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCpf(value: string): string {
  const digits = normalizeCpf(value).slice(0, CPF_LENGTH);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function calculateDigit(base: string): number {
  let sum = 0;
  for (let index = 0; index < base.length; index += 1) {
    sum += Number(base[index]) * (base.length + 1 - index);
  }
  const remainder = (sum * 10) % 11;
  return remainder === 10 ? 0 : remainder;
}

export function isValidCpf(value: string): boolean {
  const digits = normalizeCpf(value);
  if (digits.length !== CPF_LENGTH || /^(\d)\1{10}$/.test(digits)) return false;

  const firstDigit = calculateDigit(digits.slice(0, 9));
  if (firstDigit !== Number(digits[9])) return false;
  return calculateDigit(digits.slice(0, 10)) === Number(digits[10]);
}

export const cpfSchema = z
  .string()
  .trim()
  .transform(normalizeCpf)
  .refine((digits) => digits.length === CPF_LENGTH, 'CPF deve conter 11 dígitos.')
  .refine(isValidCpf, 'CPF inválido: dígitos verificadores não conferem.');
