import { z } from 'zod';
import { daysSchema, vigencyDateSchema } from '@/modules/catalog/catalog-field-schemas';

/** Entrada de política de inadimplência do catálogo (Sprint B, §6.1). */

export const createDelinquencyPolicyInputSchema = z.object({
  blockAfterDays: daysSchema,
  toleranceDays: daysSchema,
  validFrom: vigencyDateSchema,
});
