import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/errors';
import { resolveComodatoHeaderStatus } from '@/modules/billing/domain/comodato-workflow-rules';
import { recordEquipmentMovements } from '@/modules/equipment/server/equipment-movement-ledger';
import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';

/** Cancela parcelas EMITIDA/VENCIDA e recalcula o status do cabeçalho ComodatoCharge. */
export async function cancelWithdrawalOpenInstallments(
  tx: TenantTransaction,
  chargeId: string,
  installmentStatuses: readonly string[],
  userId: string,
): Promise<void> {
  await tx.comodatoInstallment.updateMany({
    where: { comodatoChargeId: chargeId, status: { in: ['EMITIDA', 'VENCIDA'] } },
    data: { status: 'CANCELADA' },
  });
  const nextStatuses = installmentStatuses.map((status) =>
    status === 'EMITIDA' || status === 'VENCIDA' ? 'CANCELADA' : status,
  );
  await tx.comodatoCharge.update({
    where: { id: chargeId },
    data: { status: resolveComodatoHeaderStatus(nextStatuses), updatedBy: userId },
  });
}

/** Atualiza inventário e grava movimento quando GESTOR ou SUPORTE confirmam devolução física. */
export async function applyReturnedWithdrawalInventory(
  tx: TenantTransaction,
  session: Session,
  withdrawal: { readonly organizationId: string; readonly inventoryId: string },
): Promise<void> {
  if ((session.scope !== 'GESTOR' && session.scope !== 'SUPORTE') || typeof tx.equipmentInventory?.findUnique !== 'function') return;
  const inventory = await tx.equipmentInventory.findUnique({
    where: { id: withdrawal.inventoryId },
    select: { id: true, status: true, distributorOrgId: true },
  });
  if (!inventory) throw new NotFoundError('Equipamento da retirada não encontrado.');
  if (session.scope === 'GESTOR' && inventory.distributorOrgId !== session.organizationId) {
    throw new ForbiddenError('Apenas o distribuidor responsável pode confirmar a devolução física.');
  }
  const nextStatus: EquipmentStatus = session.scope === 'SUPORTE' ? 'EM_ESTOQUE' : 'ESTOQUE_GESTOR';
  await tx.equipmentInventory.update({
    where: { id: inventory.id },
    data: { status: nextStatus, assignedOrgId: null, currentConsumerAccountId: null, ...(session.scope === 'SUPORTE' ? { distributorOrgId: null } : {}), updatedBy: session.userId },
  });
  if (typeof tx.equipmentMovement?.createMany === 'function') {
    await recordEquipmentMovements(tx, [{
      inventoryId: inventory.id, fromStatus: inventory.status as EquipmentStatus, toStatus: nextStatus,
      fromOrgId: withdrawal.organizationId, toOrgId: session.organizationId, actorId: session.userId,
      reason: 'Devolução física de comodato retirado',
    }]);
  }
}

/** Valida `contractItemId`, instala o hardware no destino e registra movimento. */
export async function validateAndSyncReinstalledHardware(
  tx: TenantTransaction,
  session: Session,
  params: {
    readonly withdrawalOrgId: string; readonly destinationAccountId: string;
    readonly contractItemId: string; readonly inventoryId: string;
    readonly termMonths: number; readonly now: Date;
  },
): Promise<void> {
  if (typeof tx.contractItem?.findFirst === 'function') {
    const targetItem = await tx.contractItem.findFirst({
      where: { id: params.contractItemId, consumerAccountId: params.destinationAccountId, organizationId: params.withdrawalOrgId, deletedAt: null },
      select: { id: true },
    });
    if (!targetItem) throw new ConflictError('Item de contrato inválido para esta conta consumidora.');
  }
  await tx.equipmentInventory.update({
    where: { id: params.inventoryId },
    data: { status: 'INSTALADO', currentConsumerAccountId: params.destinationAccountId, comodatoMonthsElapsed: 0, comodatoMonthsTotal: params.termMonths, installedAt: params.now, updatedBy: session.userId },
  });
  if (typeof tx.equipmentMovement?.createMany === 'function') {
    await recordEquipmentMovements(tx, [{
      inventoryId: params.inventoryId, fromStatus: 'CONSIGNADO_INTEGRADOR', toStatus: 'INSTALADO',
      fromOrgId: params.withdrawalOrgId, toOrgId: params.withdrawalOrgId, actorId: session.userId,
      reason: 'Reinstalação de equipamento de comodato retirado',
    }]);
  }
}
