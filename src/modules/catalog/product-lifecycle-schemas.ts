import { z } from 'zod';

/** Schemas Zod para ativação, inativação e exclusão lógica (soft delete) de produtos. */

export const toggleProductActiveInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  active: z.boolean(),
});

export const archiveProductInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  confirmCode: z.string().trim().min(1, 'Digite o código do produto para confirmar a exclusão.'),
});
