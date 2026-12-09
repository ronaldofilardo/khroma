import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { releaseAccountBlockWhenFullyPaid } from '@/modules/billing/server/activation-unlock';
import { activateServicesForCharge } from '@/modules/billing/server/service-activation-service';
import { countPriorPaidCharges } from '@/modules/billing/server/prior-paid-charges';
import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';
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

  const priorPaidChargesCount = await countPriorPaidCharges(tx, charge.consumerAccountId, charge.id);
  // P2: a 1ª licença só ativa com a confirmação do SUPORTE (Etapa 4).
  const activation = isActivationCharge({ priorPaidChargesCount, split: charge.split })
    ? { activatedCount: 0, activatedIds: [] as string[] }
    : await activateServicesForCharge(tx, charge, 'GATEWAY');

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
      activatedItems: activation.activatedCount,
    },
  });
}
