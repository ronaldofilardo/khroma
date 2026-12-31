import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { startOfDay } from '@/modules/billing/domain/billing-date-utils';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

/**
 * Marca parcelas de comodato vencidas como VENCIDA, atualiza cabeçalho ComodatoCharge,
 * audita cada transição e emite LICENSE_REVOKED para itens afetados na outbox XEQMATE.
 */
export async function syncOverdueComodatoInstallments(
  tx: TenantTransaction,
  organizationId: string,
  today: Date,
): Promise<number> {
  if (typeof tx.comodatoInstallment?.findMany !== 'function') return 0;

  const overdueRows = await tx.comodatoInstallment.findMany({
    where: { organizationId, status: 'EMITIDA', dueDate: { lt: startOfDay(today) } },
    select: {
      id: true,
      comodatoChargeId: true,
      comodatoCharge: { select: { contractItemId: true } },
    },
  });
  if (!Array.isArray(overdueRows) || overdueRows.length === 0) return 0;

  const installmentIds = overdueRows.map((row) => row.id);
  await tx.comodatoInstallment.updateMany({
    where: { id: { in: installmentIds }, organizationId, status: 'EMITIDA' },
    data: { status: 'VENCIDA' },
  });

  const chargeIds = [...new Set(overdueRows.map((row) => row.comodatoChargeId))];
  if (typeof tx.comodatoCharge?.updateMany === 'function') {
    await tx.comodatoCharge.updateMany({
      where: { id: { in: chargeIds }, organizationId, status: 'EMITIDA' },
      data: { status: 'VENCIDA' },
    });
  }

  for (const row of overdueRows) {
    await recordAudit(tx, null, organizationId, {
      action: 'MARK_COMODATO_INSTALLMENT_OVERDUE',
      entityType: 'ComodatoInstallment',
      entityId: row.id,
      before: { status: 'EMITIDA' },
      after: { status: 'VENCIDA', comodatoChargeId: row.comodatoChargeId },
    });
  }

  const affectedItemIds = [
    ...new Set(
      overdueRows
        .map((row) => row.comodatoCharge?.contractItemId ?? null)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  if (affectedItemIds.length > 0) {
    await emitXeqmateSignalsForItems(tx, {
      contractItemIds: affectedItemIds,
      trigger: 'ACCESS_BLOCKED',
      authorized: false,
      status: 'INTEGRATOR_DEFAULT',
      reason: 'Parcela de comodato vencida sem quitação.',
    });
  }

  return overdueRows.length;
}
