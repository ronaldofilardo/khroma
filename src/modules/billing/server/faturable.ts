import type { TenantTransaction } from '@/server/tenant-transaction';
import { NotFoundError, ValidationError } from '@/server/errors';
import { toNumber } from '@/modules/billing/server/amount';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { resolvePaymentConfiguration } from '@/modules/hierarchy/domain/hierarchy-payment-rules';
import { sumAmounts, type ChargeChannelKind } from '@/modules/billing/domain/billing-rules';
import { filterEligibleLicenseItems } from '@/modules/billing/domain/eligible-license-items';
import { applyMarginPriceOverride } from '@/modules/billing/server/margin-price-override';
import { buildFaturableItemsWhere, hasNonNullProductId } from './faturable-query';

/**
 * Conta faturável: itens LIGADOS com preço vigente (D-33).
 * Sem preço vigente a conta é recusada antes de qualquer escrita.
 */

type FaturableItem = {
  readonly id: string;
  readonly productId: string;
  readonly description: string;
  readonly activationStatus?: string;
  readonly product: {
    readonly code: string;
    readonly active: boolean;
    readonly isHardware?: boolean;
    readonly hasComodato?: boolean;
    readonly licensePrices: readonly {
      readonly validFrom: Date;
      readonly validTo: Date | null;
      readonly amount: { toString(): string };
    }[];
  };
};

export type FaturableAccount = {
  readonly id: string;
  readonly dueDay: number;
  readonly items: readonly FaturableItem[];
  readonly prices: number[];
  readonly monthlyTotal: number;
  /** Produtos cujo preço veio de `IntegratorMarginConfig` ATIVA em vez da licença. */
  readonly marginAppliedProductIds?: readonly string[];
};

/** Carrega itens ativos e aprovados; a licença CRM só entra com uso elegível. */
export async function loadFaturableAccount(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  now: Date,
  options?: { readonly excludePendingActivation?: boolean },
): Promise<FaturableAccount> {
  const account = await tx.consumerAccount.findFirst({
    where: { id: consumerAccountId, organizationId, deletedAt: null },
    include: {
      items: {
        where: buildFaturableItemsWhere(options?.excludePendingActivation),
        include: {
          product: {
            select: { code: true, active: true, isHardware: true, hasComodato: true, licensePrices: true },
          },
        },
      },
    },
  });
  if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');
  const eligibleItems = filterEligibleLicenseItems(account.items).filter(hasNonNullProductId);
  if (eligibleItems.length === 0) {
    throw new ValidationError('Nenhum ativo ligado nesta conta: nada a faturar.', {
      period: ['Nenhum ativo ligado nesta conta: nada a faturar.'],
    });
  }

  const missingCodes: string[] = [];
  const prices: number[] = [];
  for (const asset of eligibleItems) {
    const current = findCurrentLicensePrice(asset.product.licensePrices, now);
    if (current === null) {
      if (!missingCodes.includes(asset.product.code)) missingCodes.push(asset.product.code);
    } else {
      prices.push(toNumber(current.amount));
    }
  }
  if (missingCodes.length > 0) {
    const message = `Licença sem preço vigente: ${missingCodes.join(', ')}. Cadastre o preço no SUPORTE antes de faturar.`;
    throw new ValidationError(message, { period: [message] });
  }

  // Margem do Integrador ativa: valor final do cliente sobre o preço da licença.
  const marginOverride = await applyMarginPriceOverride(
    tx,
    organizationId,
    consumerAccountId,
    prices,
    eligibleItems.map((asset) => asset.productId),
  );

  return {
    id: account.id,
    dueDay: account.dueDay,
    items: eligibleItems,
    prices: [...marginOverride.prices],
    monthlyTotal: sumAmounts(marginOverride.prices),
    marginAppliedProductIds: marginOverride.appliedProductIds,
  };
}

export function resolveChargeChannel(paymentFlow: string | null): ChargeChannelKind {
  if (paymentFlow !== 'DIRETO' && paymentFlow !== 'VIA_INTEGRADOR') return 'OWN';
  return resolvePaymentConfiguration(paymentFlow).usesAsaas ? 'ASAAS' : 'OWN';
}
