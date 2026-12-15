import { z } from 'zod';
import { contractTermMonthsSchema } from '@/modules/catalog/product-commercial-schema';

const serviceIdsSchema = z
  .array(z.string().uuid())
  .max(12)
  .default([])
  .refine((serviceIds) => new Set(serviceIds).size === serviceIds.length, {
    message: 'O kit contém serviços repetidos.',
  });

export const kitEquipmentInputSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('catalog'),
    productId: z.string().uuid(),
    description: z.string().trim().min(2).max(200),
    serialNumber: z.string().trim().min(1).max(100),
    serviceIds: serviceIdsSchema,
    contractTermMonths: contractTermMonthsSchema,
  }),
  z.object({
    kind: z.literal('thirdParty'),
    name: z.string().trim().min(2).max(160),
    manufacturer: z.string().trim().min(2).max(100),
    serialNumber: z.string().trim().min(2).max(100),
    installationLocation: z.string().trim().min(2).max(200),
    serviceIds: serviceIdsSchema,
    contractTermMonths: contractTermMonthsSchema,
  }),
]);

const catalogRequestEquipmentInputSchema = z.object({
  kind: z.literal('catalogRequest'),
  productId: z.string().uuid(),
  description: z.string().trim().min(2).max(200),
  quantity: z.number().int().min(1).max(100).default(1),
  serviceIds: serviceIdsSchema,
  contractTermMonths: contractTermMonthsSchema,
});

export const kitMemberInputSchema = z.discriminatedUnion('kind', [
  ...kitEquipmentInputSchema.options,
  catalogRequestEquipmentInputSchema,
]);

function hasUniqueMemberSerials(entries: readonly z.infer<typeof kitMemberInputSchema>[]): boolean {
  const seen = new Set<string>();
  for (const entry of entries) {
    if (entry.kind !== 'catalog' && entry.kind !== 'thirdParty') continue;
    const serial = entry.serialNumber.trim();
    if (seen.has(serial)) return false;
    seen.add(serial);
  }
  return true;
}

function hasMaxExpandedUnits(entries: readonly z.infer<typeof kitMemberInputSchema>[]): boolean {
  const total = entries.reduce(
    (sum, entry) => sum + (entry.kind === 'catalogRequest' ? entry.quantity : 1),
    0,
  );
  return total <= 20;
}

const kitItemsArraySchema = z
  .array(kitMemberInputSchema)
  .max(20)
  .refine(hasUniqueMemberSerials, {
    message: 'O mesmo número de série não pode ser selecionado mais de uma vez no kit.',
  })
  .refine(hasMaxExpandedUnits, {
    message: 'O kit pode conter no máximo 20 equipamentos no total.',
  });

export const createEquipmentKitInputSchema = z.object({
  consumerAccountId: z.string().uuid(),
  name: z.string().trim().min(2).max(160),
  items: kitItemsArraySchema.refine((entries) => entries.length >= 1, {
    message: 'Adicione ao menos um equipamento ao kit.',
  }),
  serviceIds: serviceIdsSchema,
  contractTermMonths: contractTermMonthsSchema,
});

export const replaceKitEquipmentInputSchema = z.object({
  consumerAccountId: z.string().uuid(),
  oldItemId: z.string().uuid(),
  replacement: kitEquipmentInputSchema,
});

export const appendToEquipmentKitInputSchema = z
  .object({
    consumerAccountId: z.string().uuid(),
    kitId: z.string().uuid(),
    items: kitItemsArraySchema.default([]),
    serviceIds: serviceIdsSchema,
    contractTermMonths: contractTermMonthsSchema,
  })
  .refine((payload) => payload.items.length > 0 || payload.serviceIds.length > 0, {
    message: 'Selecione ao menos um equipamento ou serviço para adicionar ao kit.',
  });

export type KitEquipmentInput = z.infer<typeof kitEquipmentInputSchema>;
export type KitMemberInput = z.infer<typeof kitMemberInputSchema>;

/** Resultado de um item de equipamento gravado no kit (catálogo ou terceiro). */
export type CreatedKitEquipment = {
  readonly id: string;
  readonly productId: string | null;
  readonly productCode: string | null;
  /** Hardware Khroma nasce DESLIGADO (só liga via toggle); Não Khroma nasce LIGADO como host sem cobrança. */
  readonly status: 'DESLIGADO' | 'LIGADO';
};
