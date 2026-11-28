import { z } from 'zod';
import { cnpjSchema } from '@/lib/cnpj';

/**
 * Entradas dos cadastros do SUPORTE (Sprint B, §6.1).
 * Mensagens em pt-BR; validação de vigência e regra aprovada no domínio.
 */

export const participationActorSchema = z.enum(['SUPORTE', 'SPE', 'GESTOR']);
export type ParticipationActor = z.infer<typeof participationActorSchema>;

/** Data de vigência em `input type="date"` (YYYY-MM-DD) → Date em UTC. */
const vigencyDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida: use o formato dia/mês/ano.')
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((date) => !Number.isNaN(date.getTime()), 'Data inválida.');

/** Valor monetário aceita vírgula ou ponto e vira number com 2 casas (> 0). */
const moneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}([.,]\d{1,2})?$/, 'Valor inválido: use números com até 2 casas decimais.')
  .transform((value) => Number(value.replace(',', '.')))
  .refine((value) => Number.isFinite(value) && value > 0, 'O valor deve ser maior que zero.');

/** Valor monetário não-negativo (>= 0), útil para repasses e comodatos opcionais ou isentos. */
const nonNegativeMoneySchema = z
  .string()
  .trim()
  .regex(/^\d{1,10}([.,]\d{1,2})?$/, 'Valor inválido: use números com até 2 casas decimais.')
  .transform((value) => Number(value.replace(',', '.')))
  .refine((value) => Number.isFinite(value) && value >= 0, 'O valor não pode ser negativo.');

const percentSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}([.,]\d{1,2})?$/, 'Parcela inválida: use números com até 2 casas decimais.')
  .transform((value) => Number(value.replace(',', '.')));

const daysSchema = z
  .string()
  .trim()
  .regex(/^\d{1,3}$/, 'Informe um número inteiro de dias.')
  .transform((value) => Number(value));

export const createProductInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Código deve ter ao menos 2 caracteres.')
    .max(40, 'Código deve ter no máximo 40 caracteres.')
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9-]*$/,
      'Código pode conter apenas letras, números e hífen (sem espaços).',
    ),
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160),
  description: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().optional(),
});

export const updateProductInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160).optional(),
  description: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().nullable().optional(),
  active: z.boolean().optional(),
});

export const updateFullProductInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160),
  description: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().nullable().optional(),
  active: z.boolean().optional(),
  priceAmount: moneySchema.optional(),
  companyId: z.string().uuid('ID de empresa inválido.').nullable().optional(),
  repassAmount: moneySchema.optional(),
  khromaRepassAmount: nonNegativeMoneySchema.optional(),
  xeqmateRepassAmount: nonNegativeMoneySchema.optional(),
  sierraRepassAmount: nonNegativeMoneySchema.optional(),
  mktRepassAmount: nonNegativeMoneySchema.optional(),
  omniRepassAmount: nonNegativeMoneySchema.optional(),
  gestorRepassAmount: nonNegativeMoneySchema.optional(),
  speRepassAmount: moneySchema.optional(),
  suporteRepassAmount: moneySchema.optional(),
  baseServiceId: z.string().uuid('ID de serviço inválido.').nullable().optional(),
  associatedServiceIds: z.array(z.string().uuid()).optional(),
});

export const createFullProductInputSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Código deve ter ao menos 2 caracteres.')
    .max(40, 'Código deve ter no máximo 40 caracteres.')
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9-]*$/,
      'Código pode conter apenas letras, números e hífen (sem espaços).',
    ),
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160),
  description: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().optional(),
  baseServiceId: z.string().uuid('ID de serviço inválido.').nullable().optional(),
  associatedServiceIds: z.array(z.string().uuid()).optional(),
  priceAmount: moneySchema.optional(),
  priceValidFrom: vigencyDateSchema.optional(),
  companyId: z.string().uuid('ID de empresa inválido.').optional(),
  repassAmount: moneySchema.optional(),
  linkValidFrom: vigencyDateSchema.optional(),
  participationActor: participationActorSchema.optional(),
  participationRole: z.string().trim().min(2).max(80).optional(),
  shareAmount: moneySchema.optional(),
  participationValidFrom: vigencyDateSchema.optional(),
  khromaRepassAmount: nonNegativeMoneySchema.optional(),
  xeqmateRepassAmount: nonNegativeMoneySchema.optional(),
  sierraRepassAmount: nonNegativeMoneySchema.optional(),
  mktRepassAmount: nonNegativeMoneySchema.optional(),
  omniRepassAmount: nonNegativeMoneySchema.optional(),
  gestorRepassAmount: nonNegativeMoneySchema.optional(),
});

export const createCompanyInputSchema = z.object({
  name: z.string().trim().min(2, 'Razão social deve ter ao menos 2 caracteres.').max(160),
  document: cnpjSchema,

  // Modo 1: Vincular a produto já existente
  productId: z.string().uuid('ID de produto inválido.').optional(),
  confirmReplacement: z.boolean().optional(),

  // Modo 2: Cadastrar novo produto/serviço inline junto com a empresa
  createNewProduct: z.boolean().optional(),
  productCode: z
    .string()
    .trim()
    .min(2, 'Código deve ter ao menos 2 caracteres.')
    .max(40, 'Código deve ter no máximo 40 caracteres.')
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9-]*$/,
      'Código pode conter apenas letras, números e hífen (sem espaços).',
    )
    .optional(),
  productName: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160).optional(),
  productDescription: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().optional(),
  priceAmount: nonNegativeMoneySchema.optional(),

  // Repasses e custos vinculados à SPE
  repassAmount: nonNegativeMoneySchema.optional(),
  speShareAmount: nonNegativeMoneySchema.optional(),
  gestorRepassAmount: nonNegativeMoneySchema.optional(),
  suporteRepassAmount: nonNegativeMoneySchema.optional(),
});

export const updateCompanyInputSchema = z.object({
  companyId: z.string().uuid('ID de empresa inválido.'),
  name: z.string().trim().min(2, 'Razão social deve ter ao menos 2 caracteres.').max(160),
  active: z.boolean().optional(),

  // Modo 1: Vincular produto existente / desvincular
  productId: z.string().uuid('ID de produto inválido.').optional(),
  repassAmount: nonNegativeMoneySchema.optional(),
  speShareAmount: nonNegativeMoneySchema.optional(),
  confirmReplacement: z.boolean().optional(),
  unlinkProductId: z.string().uuid('ID de produto inválido.').optional(),

  // Modo 2: Cadastrar novo produto inline durante a edição
  createNewProduct: z.boolean().optional(),
  productCode: z
    .string()
    .trim()
    .min(2, 'Código deve ter ao menos 2 caracteres.')
    .max(40, 'Código deve ter no máximo 40 caracteres.')
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9-]*$/,
      'Código pode conter apenas letras, números e hífen (sem espaços).',
    )
    .optional(),
  productName: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160).optional(),
  productDescription: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().optional(),
  priceAmount: nonNegativeMoneySchema.optional(),
  gestorRepassAmount: nonNegativeMoneySchema.optional(),
  suporteRepassAmount: nonNegativeMoneySchema.optional(),
});

export const createProductLinkInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  companyId: z.string().uuid('ID de empresa inválido.'),
  repassAmount: moneySchema.optional(),
  validFrom: vigencyDateSchema,
});

export const endProductLinkInputSchema = z.object({
  linkId: z.string().uuid('ID de vínculo inválido.'),
  validTo: vigencyDateSchema.optional(),
});

export const createLicensePriceInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  amount: moneySchema,
  validFrom: vigencyDateSchema,
});

export const createParticipationInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  actor: participationActorSchema,
  role: z.string().trim().min(2, 'Papel deve ter ao menos 2 caracteres.').max(80),
  shareAmount: moneySchema.optional(),
  sharePercent: percentSchema.optional(),
  validFrom: vigencyDateSchema,
});

export const updateParticipationInputSchema = z.object({
  participationId: z.string().uuid('ID de participação inválido.'),
  shareAmount: moneySchema.optional(),
  sharePercent: percentSchema.optional(),
  role: z.string().trim().min(2, 'Papel deve ter ao menos 2 caracteres.').max(80).optional(),
});

export const createDelinquencyPolicyInputSchema = z.object({
  blockAfterDays: daysSchema,
  toleranceDays: daysSchema,
  validFrom: vigencyDateSchema,
});
