import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';
import { notifyLicenseRevoked } from './billing-activation-notifications';

/**
 * Revoga o direito de uso dos itens faturados quando a cobrança é estornada,
 * marcando ContractItem e EquipmentInventory associados como BLOQUEADO.
 */
export async function revokeServicesForRefundedCharge(
  tx: TenantTransaction,
  charge: { readonly id: string; readonly organizationId: string },
): Promise<{ readonly revokedCount: number; readonly revokedIds: readonly string[] }> {
  const billedIds = await resolveBilledContractItemIds(tx, charge.id);
  if (billedIds.length === 0) return { revokedCount: 0, revokedIds: [] };

  const foundRecords = await tx.contractItem.findMany({
    where: {
      id: { in: billedIds },
      organizationId: charge.organizationId,
      activationStatus: 'ATIVO',
      deletedAt: null,
    },
    select: {
      id: true,
      serialNumber: true,
      parentItem: { select: { serialNumber: true } },
    },
  });
  const activeRecords = Array.isArray(foundRecords) ? foundRecords : [];
  if (activeRecords.length === 0) return { revokedCount: 0, revokedIds: [] };

  const revokedIds = activeRecords.map((record) => record.id);
  await tx.contractItem.updateMany({
    where: { id: { in: revokedIds }, organizationId: charge.organizationId },
    data: { activationStatus: 'BLOQUEADO', paymentConfirmedAt: null },
  });

  const serials = [
    ...new Set(
      activeRecords
        .map((record) => record.serialNumber ?? record.parentItem?.serialNumber ?? null)
        .filter((serial): serial is string => Boolean(serial && serial.trim() !== '')),
    ),
  ];
  if (serials.length > 0) {
    await tx.equipmentInventory.updateMany({
      where: { serialNumber: { in: serials }, assignedOrgId: charge.organizationId },
      data: { activationStatus: 'BLOQUEADO' },
    });
  }

  await recordAudit(tx, null, charge.organizationId, {
    action: 'REVOKE_SERVICE_BY_REFUND',
    entityType: 'Charge',
    entityId: charge.id,
    before: { activationStatus: 'ATIVO' },
    after: { activationStatus: 'BLOQUEADO', itemsRevoked: revokedIds, serials },
  });
  await emitXeqmateSignalsForItems(tx, {
    contractItemIds: revokedIds,
    trigger: 'SERVICE_REVOKED',
    authorized: false,
    status: 'SERVICE_REVOKED',
    reason: 'Cobrança estornada; serviço revogado.',
  });
  await notifyLicenseRevoked(tx, { chargeId: charge.id, organizationId: charge.organizationId, revokedCount: revokedIds.length });

  return { revokedCount: revokedIds.length, revokedIds };
}
