import { z } from 'zod';

const nullableComodatoMoneySchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((raw, ctx): number | null => {
    if (raw === null || raw === undefined) return null;
    const text = typeof raw === 'number' ? String(raw) : raw.trim().replace(',', '.');
    if (text === '') return null;
    const parsed = Number(text);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Valor de comodato deve ser maior que zero quando informado.',
      });
      return z.NEVER;
    }
    return Math.round(parsed * 100) / 100;
  });

export const comodatoPriceEntryInputSchema = z.object({
  productId: z.string().uuid('ID de produto inválido.'),
  price24: nullableComodatoMoneySchema,
  price36: nullableComodatoMoneySchema,
  price48: nullableComodatoMoneySchema,
});

export const publishComodatoVersionInputSchema = z.object({
  effectiveFrom: z.preprocess(
    (raw) => (raw === undefined || raw === null || raw === '' ? new Date() : raw),
    z.coerce.date({ message: 'Data de vigência inválida.' }),
  ),
  notes: z.string().trim().max(500, 'Observação deve ter no máximo 500 caracteres.').optional(),
  entries: z
    .array(comodatoPriceEntryInputSchema)
    .min(1, 'Informe ao menos um produto para publicar versão.'),
});

export type PublishComodatoVersionInput = z.infer<typeof publishComodatoVersionInputSchema>;
