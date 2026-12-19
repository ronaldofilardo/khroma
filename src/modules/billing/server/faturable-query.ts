import type { Prisma } from '@prisma/client';

const READY_HARDWARE_OR: Prisma.ContractItemWhereInput[] = [
  { isThirdPartyHardware: true },
  { serialNumber: { not: null }, product: { is: { isHardware: true, active: true, deletedAt: null } } },
  { status: 'LIGADO', product: { is: { active: true, deletedAt: null } } },
];

const KIT_HARDWARE_ANCHOR_WHERE: Prisma.ContractItemWhereInput = {
  equipmentKitId: { not: null },
  replacedByItemId: null,
  deletedAt: null,
  OR: READY_HARDWARE_OR,
};

/**
 * Filtro de itens ligados para apuração de cobrança e fechamento mensal.
 * Inclui hardware pai/kit pronto (com S/N ou terceiro), mesmo com status
 * DESLIGADO, alinhado à validação de habilitação de serviços.
 */
export function buildFaturableItemsWhere(
  excludePendingActivation = false,
): Prisma.ContractItemWhereInput {
  const billableWhere: Prisma.ContractItemWhereInput = {
    status: 'LIGADO',
    deletedAt: null,
    ...(excludePendingActivation
      ? { activationStatus: { notIn: ['AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO'] } }
      : {}),
    AND: [
      {
        OR: [
          { isThirdPartyHardware: true },
          { product: { is: { active: true, deletedAt: null } } },
        ],
      },
      {
        OR: [
          { parentItemId: null },
          { parentItem: { is: { deletedAt: null, OR: READY_HARDWARE_OR } } },
        ],
      },
    ],
  };
  return { OR: [billableWhere, KIT_HARDWARE_ANCHOR_WHERE] };
}

export function hasNonNullProductId<T extends { readonly productId: string | null }>(
  asset: T,
): asset is T & { readonly productId: string } {
  return asset.productId !== null;
}
