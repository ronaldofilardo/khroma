import { z } from 'zod';

const serviceIdsSchema = z
  .array(z.string().uuid())
  .max(12)
  .default([])
  .refine((serviceIds) => new Set(serviceIds).size === serviceIds.length, {
    message: 'A personalização contém serviços repetidos.',
  });

export const comboEquipmentInputSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('catalog'),
    productId: z.string().uuid(),
    description: z.string().trim().min(2).max(200),
    serialNumber: z.string().trim().min(1).max(100),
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

export const catalogRequestEquipmentInputSchema = z.object({
  kind: z.literal('catalogRequest'),
  productId: z.string().uuid(),
  description: z.string().trim().min(2).max(200),
  quantity: z.number().int().min(1).max(100).default(1),
});

export const comboMemberInputSchema = z.discriminatedUnion('kind', [
  ...comboEquipmentInputSchema.options,
  catalogRequestEquipmentInputSchema,
]);

function hasUniqueCatalogSerials(entries: readonly z.infer<typeof comboMemberInputSchema>[]): boolean {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (entry.kind !== 'catalog') continue;
    const serial = entry.serialNumber.trim();
    if (seen.has(serial)) return false;
    seen.add(serial);
  }
  return true;
}

export const createEquipmentComboInputSchema = z.object({
  consumerAccountId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  items: z
    .array(comboMemberInputSchema)
    .min(1)
    .max(20)
    .refine(hasUniqueCatalogSerials, {
      message: 'O mesmo número de série não pode ser selecionado mais de uma vez na personalização.',
    }),
  serviceIds: serviceIdsSchema,
});

export const replaceComboEquipmentInputSchema = z.object({
  consumerAccountId: z.string().uuid(),
  oldItemId: z.string().uuid(),
  replacement: comboEquipmentInputSchema,
});

export type ComboEquipmentInput = z.infer<typeof comboEquipmentInputSchema>;
export type ComboMemberInput = z.infer<typeof comboMemberInputSchema>;

/** Resultado de um item de equipamento gravado no combo (catálogo ou terceiro). */
export type CreatedComboEquipment = {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  /** Invariante global: criação nunca liga a licença (ativação só pelo toggle). */
  readonly status: 'DESLIGADO';
};
