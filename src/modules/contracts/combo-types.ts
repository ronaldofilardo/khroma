import { z } from 'zod';

const serviceIdsSchema = z
  .array(z.string().uuid())
  .max(12)
  .default([])
  .refine((serviceIds) => new Set(serviceIds).size === serviceIds.length, {
    message: 'O combo contém serviços repetidos.',
  });
const assetStatusSchema = z.enum(['LIGADO', 'DESLIGADO']);

export const comboEquipmentInputSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('catalog'),
    productId: z.string().uuid(),
    description: z.string().trim().min(2).max(200),
    serialNumber: z.string().trim().min(1).max(100),
    status: assetStatusSchema.default('LIGADO'),
  }),
  z.object({
    kind: z.literal('thirdParty'),
    name: z.string().trim().min(2).max(160),
    manufacturer: z.string().trim().min(2).max(100),
    suggestedCode: z.string().trim().max(40).optional(),
    serialNumber: z.string().trim().max(100).optional(),
    installationLocation: z.string().trim().min(2).max(200),
    description: z.string().trim().max(500).optional(),
  }),
]);

export const createEquipmentComboInputSchema = z.object({
  consumerAccountId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  items: z.array(comboEquipmentInputSchema).min(1).max(20),
  serviceIds: serviceIdsSchema,
});

export const replaceComboEquipmentInputSchema = z.object({
  consumerAccountId: z.string().uuid(),
  oldItemId: z.string().uuid(),
  replacement: comboEquipmentInputSchema,
});

export type ComboEquipmentInput = z.infer<typeof comboEquipmentInputSchema>;

/** Resultado de um item de equipamento gravado no combo (catálogo ou terceiro). */
export type CreatedComboEquipment = {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly status: 'LIGADO' | 'DESLIGADO';
};
