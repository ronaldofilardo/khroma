import { z } from 'zod';
import {
  moneySchema,
  nonNegativeMoneySchema,
  participationActorSchema,
  vigencyDateSchema,
} from '@/modules/catalog/catalog-field-schemas';
import { equipmentPriceField, termPriceFields } from '@/modules/catalog/product-commercial-schema';
import { hardwareCategorySchema } from '@/modules/catalog/hardware-category-schema';

/** Entradas de produto/serviço do catálogo (Sprint B, §6.1). */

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
  isHardware: z.boolean().optional(), hardwareCategory: hardwareCategorySchema.nullable().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().optional(),
  equipmentPrice: equipmentPriceField,
});

export const updateProductInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160).optional(),
  description: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(), hardwareCategory: hardwareCategorySchema.nullable().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().nullable().optional(),
  equipmentPrice: equipmentPriceField,
  active: z.boolean().optional(),
});

export const updateFullProductInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  name: z.string().trim().min(2, 'Nome deve ter ao menos 2 caracteres.').max(160),
  description: z.string().trim().max(500, 'Descrição deve ter no máximo 500 caracteres.').optional(),
  isHardware: z.boolean().optional(), hardwareCategory: hardwareCategorySchema.nullable().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().nullable().optional(),
  equipmentPrice: equipmentPriceField,
  active: z.boolean().optional(),
  priceAmount: moneySchema.optional(),
  ...termPriceFields,
  companyId: z.string().uuid('ID de empresa inválido.').nullable().optional(),
  repassAmount: moneySchema.optional(),
  khromaRepassAmount: nonNegativeMoneySchema.optional(),
  xeqmateRepassAmount: nonNegativeMoneySchema.optional(),
  sierraRepassAmount: nonNegativeMoneySchema.optional(),
  mktRepassAmount: nonNegativeMoneySchema.optional(),
  omniRepassAmount: nonNegativeMoneySchema.optional(),
  gestorRepassAmount: nonNegativeMoneySchema.optional(),
  supplierRepassAmount: moneySchema.optional(),
  suporteRepassAmount: moneySchema.optional(),
  baseServiceIds: z.array(z.string().uuid('ID de serviço inválido.')).optional(),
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
  isHardware: z.boolean().optional(), hardwareCategory: hardwareCategorySchema.nullable().optional(),
  hasComodato: z.boolean().optional(),
  comodatoMonths: z.number().int().positive().optional(),
  equipmentPrice: equipmentPriceField,
  baseServiceIds: z.array(z.string().uuid('ID de serviço inválido.')).optional(),
  associatedServiceIds: z.array(z.string().uuid()).optional(),
  priceAmount: moneySchema.optional(),
  ...termPriceFields,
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
