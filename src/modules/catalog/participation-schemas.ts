import { z } from 'zod';
import {
  moneySchema,
  percentSchema,
  participationActorSchema,
  vigencyDateSchema,
} from '@/modules/catalog/catalog-field-schemas';

/** Entradas de participação/repartição do catálogo (Sprint B, §6.1). */

export const createParticipationInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  actor: participationActorSchema,
  role: z.string().trim().min(2, 'Papel deve ter ao menos 2 caracteres.').max(80),
  termMonths: z.coerce.number().int().min(12).max(60).optional(),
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
