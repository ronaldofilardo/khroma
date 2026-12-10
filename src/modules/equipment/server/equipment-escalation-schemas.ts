import { z } from 'zod';

export const batchEscalateSchema = z.object({
  entries: z
    .array(
      z.object({
        originRequestId: z.string().uuid('Solicitação de origem inválida.'),
        quantity: z.number().int().min(1).max(100),
        notes: z.string().trim().max(500).optional(),
      }),
    )
    .min(1, 'Nenhuma solicitação faltante selecionada.')
    .max(50, 'Limite de 50 solicitações por envio em lote.')
    .refine(
      (entries) => new Set(entries.map((entry) => entry.originRequestId)).size === entries.length,
      { message: 'Há solicitações duplicadas no envio em lote.' },
    ),
});
