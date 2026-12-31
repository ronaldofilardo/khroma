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

const positiveMoneySchema = z
  .union([z.number(), z.string()])
  .transform((raw) => {
    const normalized = typeof raw === 'number' ? raw : Number(String(raw).replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(normalized) ? Math.round(normalized * 100) / 100 : NaN;
  })
  .refine((val) => Number.isFinite(val) && val > 0, 'Informe um valor positivo para a Nota Fiscal.');

export const validateSupplierInvoiceSchema = z.object({
  period: periodSchema,
  actorCompanyId: z.string().uuid('Empresa inválida.').nullable(),
  actorOrgId: z.string().uuid('Organização inválida.').nullable(),
  lineIds: z.array(z.string().uuid('ID de linha inválido.')).min(1, 'Nenhuma linha selecionada.'),
  invoiceNumber: z.string().trim().min(1, 'Informe o número da Nota Fiscal.').max(80),
  invoiceAmount: positiveMoneySchema,
});

export const paySupplierGroupSchema = z.object({
  period: periodSchema,
  lineIds: z.array(z.string().uuid('ID de linha inválido.')).min(1, 'Nenhuma linha selecionada.'),
});

export const submitGestorDistributionInvoiceSchema = z.object({
  period: periodSchema,
  invoiceNumber: z.string().trim().min(1, 'Informe o número da Nota Fiscal.').max(80),
  invoiceAmount: positiveMoneySchema,
});
