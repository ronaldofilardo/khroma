import { z } from 'zod';
import { moneySchema, vigencyDateSchema } from '@/modules/catalog/catalog-field-schemas';

/** Entrada de preço de licença do catálogo (Sprint B, §6.1). */

const termMonthsSchema = z.preprocess(
  (raw) => (raw === '' || raw === null || raw === undefined ? 24 : Number(raw)),
  z.union([z.literal(24), z.literal(36), z.literal(48)], {
    message: 'Prazo inválido: informe 24, 36 ou 48 meses.',
  }),
);

export const createLicensePriceInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  termMonths: termMonthsSchema.default(24),
  amount: moneySchema,
  validFrom: vigencyDateSchema,
});
