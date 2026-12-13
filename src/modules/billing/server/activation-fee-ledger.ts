import type { TenantTransaction } from '@/server/tenant-transaction';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { OPERATIONAL_FEE_AMOUNT } from '@/modules/billing/domain/billing-rules';

/** Registra taxa operacional (R$ 2,00) de forma idempotente quando ativação Asaas é confirmada. */
export async function recordActivationFeeIfAsaas(
  tx: TenantTransaction,
  charge: { readonly id: string; readonly organizationId: string; readonly channel: string },
): Promise<boolean> {
  if (charge.channel !== 'ASAAS') return false;
  if (typeof tx.chargeItem?.findFirst !== 'function') return false;
  const feeItem = await tx.chargeItem.findFirst({
    where: { chargeId: charge.id, type: 'FEE' },
    select: { id: true },
  });
  if (!feeItem) return false;

  if (typeof tx.operationalFeeEntry?.findFirst === 'function') {
    const existing = await tx.operationalFeeEntry.findFirst({
      where: { chargeId: charge.id },
      select: { id: true },
    });
    if (existing) return false;
  }

  try {
    await tx.operationalFeeEntry.create({
      data: {
        organizationId: charge.organizationId,
        chargeId: charge.id,
        kind: 'APURADA',
        amount: OPERATIONAL_FEE_AMOUNT,
        reason: 'Taxa de boleto Asaas confirmada manualmente na ativação.',
      },
    });
    return true;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    return false;
  }
}
