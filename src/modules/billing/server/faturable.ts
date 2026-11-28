import type { TenantTransaction } from '@/server/tenant-transaction';
import { NotFoundError, ValidationError } from '@/server/errors';
import { toNumber } from '@/modules/billing/server/amount';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-rules';
import { resolvePaymentConfiguration } from '@/modules/hierarchy/domain/hierarchy-rules';
import { sumAmounts, type ChargeChannelKind } from '@/modules/billing/domain/billing-rules';

/**
 * Conta faturável: itens LIGADOS com preço vigente (D-33).
 * Sem preço vigente a conta é recusada antes de qualquer escrita.
 */

type FaturableItem = {
  readonly id: string;
  readonly productId: string;
  readonly description: string;
  readonly product: {
    readonly code: string;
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
};

/** Carrega a conta com itens LIGADOS e seus preços vigentes; recusa sem preço. */
export async function loadFaturableAccount(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  now: Date,
): Promise<FaturableAccount> {
  const account = await tx.consumerAccount.findFirst({
    where: { id: consumerAccountId, organizationId, deletedAt: null },
    include: {
      items: {
        where: { status: 'LIGADO' },
        include: { product: { select: { code: true, licensePrices: true } } },
      },
    },
  });
  if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');
  if (account.items.length === 0) {
    throw new ValidationError('Nenhum ativo ligado nesta conta: nada a faturar.', {
      period: ['Nenhum ativo ligado nesta conta: nada a faturar.'],
    });
  }

  const missingCodes: string[] = [];
  const prices: number[] = [];
  for (const asset of account.items) {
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

  return {
    id: account.id,
    dueDay: account.dueDay,
    items: account.items,
    prices,
    monthlyTotal: sumAmounts(prices),
  };
}

export function resolveChargeChannel(paymentFlow: string | null): ChargeChannelKind {
  if (paymentFlow !== 'DIRETO' && paymentFlow !== 'VIA_INTEGRADOR') return 'OWN';
  return resolvePaymentConfiguration(paymentFlow).usesAsaas ? 'ASAAS' : 'OWN';
}
