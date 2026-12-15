import type { Prisma } from '@prisma/client';

/**
 * Filtro de itens ligados para apuração de cobrança e fechamento mensal.
 * Inclui hardware Não Khroma para manter elegibilidade de serviços filhos e kits.
 */
export const FATURABLE_ITEMS_WHERE: Prisma.ContractItemWhereInput = {
  status: 'LIGADO',
  deletedAt: null,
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
        {
          parentItem: {
            is: {
              status: 'LIGADO',
              deletedAt: null,
              OR: [
                { isThirdPartyHardware: true },
                { product: { is: { active: true, deletedAt: null } } },
              ],
            },
          },
        },
      ],
    },
  ],
};

export function buildFaturableItemsWhere(
  excludePendingActivation = false,
): Prisma.ContractItemWhereInput {
  if (!excludePendingActivation) return FATURABLE_ITEMS_WHERE;
  return { ...FATURABLE_ITEMS_WHERE, activationStatus: { not: 'AGUARDANDO_PAGAMENTO' } };
}

export function hasNonNullProductId<T extends { readonly productId: string | null }>(
  asset: T,
): asset is T & { readonly productId: string } {
  return asset.productId !== null;
}
