import { z } from 'zod';
import { cnpjSchema } from '@/lib/cnpj';
import { normalizeCep } from '@/lib/cep';
import { ACCOUNT_KINDS, ASSET_STATUSES } from '@/modules/contracts/domain/contracts-rules';

/**
 * Entradas do painel do Integrador (Sprints C e D, §6.4).
 * Mensagens em pt-BR; regras de licença e faturamento no domínio.
 */

const consumerAccountKindSchema = z.enum(ACCOUNT_KINDS);

const assetStatusSchema = z.enum(ASSET_STATUSES);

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

export const createContractItemInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  productId: z.string().uuid('ID de produto inválido.'),
  description: z
    .string()
    .trim()
    .min(2, 'Descrição do ativo deve ter ao menos 2 caracteres.')
    .max(200, 'Descrição do ativo deve ter no máximo 200 caracteres.'),
  serialNumber: z.string().trim().max(100).optional(),
  status: assetStatusSchema.optional().default('DESLIGADO'),
  serviceIds: z.array(z.string().uuid()).optional(),
  parentItemId: z.string().uuid('ID de ativo pai inválido.').optional(),
});

export const setAssetStatusInputSchema = z.object({
  itemId: z.string().uuid('ID de ativo inválido.'),
  status: assetStatusSchema,
});

export const updateContractItemInputSchema = z.object({
  itemId: z.string().uuid('ID de ativo inválido.'),
  description: z
    .string()
    .trim()
    .min(2, 'Descrição do ativo deve ter ao menos 2 caracteres.')
    .max(200, 'Descrição do ativo deve ter no máximo 200 caracteres.'),
  serialNumber: z.string().trim().max(100).optional(),
});

export const deleteContractItemInputSchema = z.object({
  itemId: z.string().uuid('ID de ativo inválido.'),
});

export const requestNonKhromaEquipmentInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  name: z.string().trim().min(2, 'Nome do equipamento deve ter ao menos 2 caracteres.').max(160),
  manufacturer: z.string().trim().min(2, 'Fabricante deve ter ao menos 2 caracteres.').max(100),
  suggestedCode: z.string().trim().max(40).optional(),
  serialNumber: z.string().trim().max(100).optional(),
  serviceId: z.string().uuid('ID de serviço inválido.').optional(),
  description: z.string().trim().max(500).optional(),
  installationLocation: z
    .string()
    .trim()
    .min(2, 'Local de instalação deve ter ao menos 2 caracteres.')
    .max(200),
});
