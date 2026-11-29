import { z } from 'zod';
import { cnpjSchema } from '@/lib/cnpj';
import { normalizeCep } from '@/lib/cep';
import {
  assetStatusSchema,
  consumerAccountKindSchema,
} from '@/modules/contracts/contract-enum-schemas';

/**
 * Entradas da conta do consumidor (Sprint C, §6.4).
 * Mensagens em pt-BR; regras de licença e faturamento no domínio.
 */

/** Dia do vencimento (1..31, D-25) como string de formulário → number. */
const dueDaySchema = z
  .string()
  .trim()
  .regex(/^\d{1,2}$/, 'Informe o dia do mês (1 a 31).')
  .transform((value) => Number(value));

function validatePjResponsibleFields(
  data: {
    responsibleName?: string;
    responsibleCpf?: string;
    responsibleEmail?: string;
    responsiblePhone?: string;
    responsibleRole?: string;
  },
  ctx: z.RefinementCtx,
) {
  if (!data.responsibleName || data.responsibleName.length < 2) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['responsibleName'], message: 'Nome do responsável é obrigatório para Pessoa Jurídica.' });
  }
  if (!data.responsibleCpf || data.responsibleCpf.replace(/\D/g, '').length !== 11) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['responsibleCpf'], message: 'CPF válido do responsável é obrigatório.' });
  }
  if (!data.responsibleEmail || !data.responsibleEmail.includes('@')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['responsibleEmail'], message: 'E-mail do responsável é obrigatório.' });
  }
  if (!data.responsiblePhone || data.responsiblePhone.replace(/\D/g, '').length < 10) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['responsiblePhone'], message: 'Telefone do responsável é obrigatório.' });
  }
  if (!data.responsibleRole || data.responsibleRole.length < 2) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['responsibleRole'], message: 'Cargo na empresa é obrigatório.' });
  }
}

export const createConsumerAccountInputSchema = z
  .object({
    name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160),
    kind: consumerAccountKindSchema,
    dueDay: dueDaySchema,
    document: z.string().trim().max(18).optional(),
    cep: z.string().trim().max(9).optional(),
    addressNumber: z.string().trim().max(20).optional(),
    phone: z.string().trim().max(20).optional(),
    email: z.string().trim().max(160).optional(),
    responsibleName: z.string().trim().max(160).optional(),
    responsibleCpf: z.string().trim().max(14).optional(),
    responsibleEmail: z.string().trim().max(160).optional(),
    responsiblePhone: z.string().trim().max(20).optional(),
    responsibleRole: z.string().trim().max(80).optional(),
    leadId: z.string().uuid('ID de lead inválido.').optional(),
    productId: z.string().uuid('ID de produto inválido.').optional(),
    serialNumber: z.string().trim().max(100).optional(),
    productDescription: z.string().trim().max(200).optional(),
    initialAssetStatus: assetStatusSchema.optional().default('DESLIGADO'),
  })
  .superRefine((data, ctx) => {
    const digits = (data.document ?? '').replace(/\D/g, '');
    if (digits.length > 0 && digits.length !== 11 && digits.length !== 14) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['document'],
        message: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.',
      });
    }
    if (digits.length === 14 && !cnpjSchema.safeParse(digits).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['document'],
        message: 'CNPJ inválido.',
      });
    }
    if (data.cep && normalizeCep(data.cep).length !== 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cep'],
        message: 'CEP deve conter 8 dígitos.',
      });
    }
    if (digits.length === 14 && !data.leadId) {
      validatePjResponsibleFields(data, ctx);
    }
  });

export const updateDueDayInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  dueDay: dueDaySchema,
});
