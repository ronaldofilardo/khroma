import { z } from 'zod';
import { cnpjSchema } from '@/lib/cnpj';
import { nonNegativeMoneySchema } from '@/modules/catalog/catalog-field-schemas';

/** Entradas de empresa parceira do catálogo (Sprint B, §6.1). */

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

  // Repasses e custos vinculados ao Fornecedor
  repassAmount: nonNegativeMoneySchema.optional(),
  supplierShareAmount: nonNegativeMoneySchema.optional(),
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
  supplierShareAmount: nonNegativeMoneySchema.optional(),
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
