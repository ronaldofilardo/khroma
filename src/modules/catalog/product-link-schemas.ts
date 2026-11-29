import { z } from 'zod';
import { moneySchema, vigencyDateSchema } from '@/modules/catalog/catalog-field-schemas';

/** Entradas de vínculo produto ↔ empresa do catálogo (Sprint B, §6.1). */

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
