import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getOperationalFee, sumAmounts } from '@/modules/billing/domain/billing-rules';
import { loadFaturableAccount, resolveChargeChannel, type FaturableAccount } from './faturable';
import { partitionBySplit } from './first-boleto-partition';
import { buildChargeLines, toPrismaChargeItemCreates } from './charge-lines-builder';
import { syncActivationComodatoForChargeInTx } from './activation-comodato-emitter';

export async function loadServiceOnlyAccount(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  now: Date,
): Promise<FaturableAccount | null> {
  try {
    const account = await loadFaturableAccount(tx, organizationId, consumerAccountId, now, {
      skipMarginOverride: true,
    });
    const serviceGroup = partitionBySplit(account)[0];
    if (!serviceGroup) return null;
    return {
      id: account.id,
      dueDay: account.dueDay,
      items: serviceGroup.items,
      prices: serviceGroup.prices,
      monthlyTotal: serviceGroup.monthlyTotal,
    };
  } catch (error) {
    if (error instanceof ValidationError && error.message === 'Nenhum ativo ligado nesta conta: nada a faturar.') {
      return null;
    }
    throw error;
  }
}

export function pickUnbilledAccount(
  account: FaturableAccount,
  billedIds: ReadonlySet<string>,
): FaturableAccount | null {
  const unbilledEntries: FaturableAccount['items'][number][] = [];
  const unbilledPrices: number[] = [];
  account.items.forEach((asset, index) => {
    if (billedIds.has(asset.id)) return;
    unbilledEntries.push(asset);
    unbilledPrices.push(account.prices[index] ?? 0);
  });
  if (unbilledEntries.length === 0) return null;
  return {
    id: account.id,
    dueDay: account.dueDay,
    items: unbilledEntries,
    prices: unbilledPrices,
    monthlyTotal: sumAmounts(unbilledPrices),
  };
}

export async function recomposeDraftActivationCharge(
  tx: TenantTransaction,
  input: {
    readonly session: Session;
    readonly chargeId: string;
    readonly serviceAccount: FaturableAccount;
    readonly now: Date;
  },
): Promise<string> {
  const organization = await tx.organization.findUnique({
    where: { id: input.session.organizationId },
    select: { paymentFlow: true },
  });
  const channel = resolveChargeChannel(organization?.paymentFlow ?? null);
  const { lines, total } = buildChargeLines({
    organizationId: input.session.organizationId,
    items: input.serviceAccount.items,
    prices: input.serviceAccount.prices,
    factor: 1,
    fee: getOperationalFee(channel),
  });

  await tx.chargeItem.deleteMany({ where: { chargeId: input.chargeId } });
  await tx.charge.update({
    where: { id: input.chargeId, organizationId: input.session.organizationId },
    data: { totalAmount: total, items: { create: toPrismaChargeItemCreates(lines) } },
  });
  const synced = await syncActivationComodatoForChargeInTx(tx, {
    session: input.session, chargeId: input.chargeId, consumerAccountId: input.serviceAccount.id,
    serviceContractItemIds: input.serviceAccount.items.map((asset) => asset.id), now: input.now,
  });
  const finalTotal = synced.changed && synced.totalAmount !== null ? synced.totalAmount : total;

  await recordAudit(tx, input.session.userId, input.session.organizationId, {
    action: 'RECOMPOSE_ACTIVATION_CHARGE',
    entityType: 'Charge',
    entityId: input.chargeId,
    after: {
      consumerAccountId: input.serviceAccount.id,
      total: finalTotal,
      servicesCount: input.serviceAccount.items.length,
      at: input.now,
    },
  });
  return input.chargeId;
}
