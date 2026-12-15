import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { releaseAccountBlockWhenFullyPaid } from '@/modules/billing/server/activation-unlock';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';

type PaidConsumerCharge = {
  readonly id: string;
  readonly organizationId: string;
  readonly consumerAccountId: string;
  readonly status: string;
  readonly split?: string;
  readonly items: ReadonlyArray<{ readonly type: string }>;
};

export async function applyConsumerChargePayment(
  tx: TenantTransaction,
  charge: PaidConsumerCharge,
  now: Date,
): Promise<void> {
  await tx.charge.update({
    where: { id: charge.id, organizationId: charge.organizationId },
    data: { status: 'PAGA', paidAt: now },
  });

  const hasFee = charge.items.some((line) => line.type === 'FEE');
  if (hasFee) {
    try {
      await tx.operationalFeeEntry.create({
        data: {
          organizationId: charge.organizationId,
          chargeId: charge.id,
          kind: 'APURADA',
          amount: OPERATIONAL_FEE_AMOUNT,
          reason: 'Taxa de boleto Asaas cobrada do consumidor.',
        },
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
    }
  }

  const released = await releaseAccountBlockWhenFullyPaid(tx, {
    organizationId: charge.organizationId,
    consumerAccountId: charge.consumerAccountId,
    excludeChargeId: charge.id,
    reason: 'Quitação da cobrança via webhook Asaas.',
  });

  await recordAudit(tx, null, charge.organizationId, {
    action: 'MARK_CHARGE_PAID',
    entityType: 'Charge',
    entityId: charge.id,
    before: { status: charge.status },
    after: {
      status: 'PAGA',
      paidAt: now,
      feeRegistered: hasFee,
      releasedBlocks: released,
      activatedItems: 0,
    },
  });
}
