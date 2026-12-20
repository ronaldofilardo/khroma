import { z } from 'zod';
import { cnpjSchema } from '@/lib/cnpj';
import { normalizeCep } from '@/lib/cep';
import { consumerAccountKindSchema } from '@/modules/contracts/contract-enum-schemas';
import { validatePjResponsibleFields } from '@/modules/contracts/consumer-account-schemas';

export const updateConsumerAccountInputSchema = z
  .object({
    accountId: z.string().uuid('ID de cliente inválido.'),
    name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160),
    kind: consumerAccountKindSchema,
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
    if (digits.length === 14) {
      validatePjResponsibleFields(data, ctx);
    }
  });
