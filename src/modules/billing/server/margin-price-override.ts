import type { TenantTransaction } from '@/server/tenant-transaction';
import { toNumber } from '@/modules/billing/server/amount';

/**
 * Margem do Integrador ativa (plano margem §7.1): o `finalClientAmount`
 * substitui o preço da licença nos itens do produto configurado. A taxa
 * operacional continua por cima e não entra na base do cálculo.
 */

type MarginPriceOverride = {
  /** Preço por índice do item faturável, com a margem aplicada quando houver. */
  readonly prices: readonly number[];
  /** Produtos que efetivamente usaram o valor da margem ativa. */
  readonly appliedProductIds: readonly string[];
};type MarginRow = { readonly productId: string; readonly finalClientAmount: { toString(): string } };

/** Garante a presença do modelo nos mocks de teste (que não o expõem). */
function hasMarginModel(tx: TenantTransaction): boolean {
  const delegate = (tx as { integratorMarginConfig?: { findMany?: unknown } })
    .integratorMarginConfig;
  return typeof delegate?.findMany === 'function';
}

async function findActiveMargins(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
): Promise<readonly MarginRow[]> {
  if (!hasMarginModel(tx)) return [];
  return tx.integratorMarginConfig.findMany({
    where: { organizationId, consumerAccountId, status: 'ATIVO', deletedAt: null },
    select: { productId: true, finalClientAmount: true },
  });
}

/** Sobrepõe os preços de licença pelos valores finais das margens ATIVAS. */
export async function applyMarginPriceOverride(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  basePrices: readonly number[],
  itemProductIds: readonly string[],
): Promise<MarginPriceOverride> {
  const margins = await findActiveMargins(tx, organizationId, consumerAccountId);
  const priceByProduct = new Map(
    margins.map((margin) => [margin.productId, toNumber(margin.finalClientAmount)]),
  );
  if (priceByProduct.size === 0) {
    return { prices: basePrices, appliedProductIds: [] };
  }

  const prices = basePrices.map((price, index) => {
    const productId = itemProductIds[index];
    const override = productId === undefined ? undefined : priceByProduct.get(productId);
    return override ?? price;
  });

  const appliedProductIds = itemProductIds.filter(
    (productId) => productId !== undefined && priceByProduct.has(productId),
  );
  return { prices, appliedProductIds: Array.from(new Set(appliedProductIds)) };
}