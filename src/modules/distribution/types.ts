import { z } from 'zod';

/**
 * Entradas da apuração e distribuição de receitas (Sprint I, §6.7).
 * Mensagens em pt-BR; as regras de base, carteira e fechamento ficam no domínio.
 */

const periodSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Período inválido: use AAAA-MM (ex.: 2026-11).');

export const generateDistributionInputSchema = z.object({
  period: periodSchema,
});

export const distributionRunIdInputSchema = z.object({
  runId: z.string().uuid('ID de lote inválido.'),
});

export const validateDistributionLineInvoiceSchema = z.object({
  lineId: z.string().uuid('ID de linha inválido.'),
  invoiceNumber: z.string().trim().min(1, 'Informe o número da Nota Fiscal.').max(80),
});

export const distributionLineIdInputSchema = z.object({
  lineId: z.string().uuid('ID de linha inválido.'),
});
