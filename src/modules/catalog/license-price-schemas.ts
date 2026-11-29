import { z } from 'zod';
import { moneySchema, vigencyDateSchema } from '@/modules/catalog/catalog-field-schemas';

/** Entrada de preço de licença do catálogo (Sprint B, §6.1). */

export const createLicensePriceInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  amount: moneySchema,
  validFrom: vigencyDateSchema,
});
