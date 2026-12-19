import { z } from 'zod';

/**
 * Primitivas de campo das entradas dos cadastros do SUPORTE (Sprint B, §6.1).
 * Mensagens em pt-BR; validação de vigência e regra aprovada no domínio.
 */

export const participationActorSchema = z.enum(['SUPORTE', 'FORNECEDOR', 'GESTOR']);
export type ParticipationActor = z.infer<typeof participationActorSchema>;

/** Data de vigência em `input type="date"` (YYYY-MM-DD) → Date em UTC. */
export const vigencyDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida: use o formato dia/mês/ano.')
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((date) => !Number.isNaN(date.getTime()), 'Data inválida.');

/** Valor monetário aceita vírgula ou ponto e vira number com 2 casas (> 0). */
export const moneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}([.,]\d{1,2})?$/, 'Valor inválido: use números com até 2 casas decimais.')
  .transform((value) => Number(value.replace(',', '.')))
  .refine((value) => Number.isFinite(value) && value > 0, 'O valor deve ser maior que zero.');

/** Valor monetário não-negativo (>= 0), útil para repasses e comodatos opcionais ou isentos. */
export const nonNegativeMoneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}([.,]\d{1,2})?$/, 'Valor inválido: use números com até 2 casas decimais.')
  .transform((value) => Number(value.replace(',', '.')))
  .refine((value) => Number.isFinite(value) && value >= 0, 'O valor não pode ser negativo.');

export const percentSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}([.,]\d{1,2})?$/, 'Parcela inválida: use números com até 2 casas decimais.')
  .transform((value) => Number(value.replace(',', '.')));

export const daysSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}$/, 'Informe um número inteiro de dias.')
  .transform((value) => Number(value));
