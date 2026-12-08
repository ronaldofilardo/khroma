import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import type { EquipmentStatus } from '../domain/equipment-status';
import { validateReturnTransition } from '../domain/custody-rules';
import { recordEquipmentMovements } from './equipment-movement-ledger';

export async function returnHardwareToGestor(session: Session, serialNumber: string) {
  assertAuthorized(session, 'equipment:return');
  const trimmedSerial = serialNumber.trim();
  if (!trimmedSerial) throw new Error('Número de série não informado.');

  return executeTenantTransaction(session, 'equipment:return', async (tx) => {
    const existing = await tx.equipmentInventory.findUnique({
      where: { serialNumber: trimmedSerial },
      select: {
        id: true, serialNumber: true, status: true, currentConsumerAccountId: true,
        distributorOrgId: true, assignedOrgId: true, parentInventoryId: true,
        bundleComponents: { select: { id: true, serialNumber: true, status: true } },
      },
    });
    if (!existing) throw new Error('Equipamento não encontrado.');
    if (existing.distributorOrgId !== session.organizationId) {
      throw new Error('Apenas o gestor distribuidor responsável pode recolher este totem.');
    }
    if (existing.parentInventoryId) {
      throw new Error('Componentes acoplados devem ser devolvidos junto com o equipamento principal.');
    }

    const transition = validateReturnTransition(existing.status);
    if (!transition.valid) throw new Error(transition.error);

    if (existing.currentConsumerAccountId) {
      const now = new Date();
      await tx.contractItem.updateMany({
        where: {
          consumerAccountId: existing.currentConsumerAccountId,
          serialNumber: trimmedSerial,
          deletedAt: null,
          status: 'LIGADO',
        },
        data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
      });
      await tx.contractItem.updateMany({
        where: {
          parentItem: { serialNumber: trimmedSerial, consumerAccountId: existing.currentConsumerAccountId },
          deletedAt: null,
          status: 'LIGADO',
        },
        data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
      });
    }

    const allRecords = [
      { id: existing.id, status: existing.status as EquipmentStatus },
      ...existing.bundleComponents.map((comp) => ({ id: comp.id, status: comp.status as EquipmentStatus })),
    ];

    await tx.equipmentInventory.updateMany({
      where: { id: { in: allRecords.map((record) => record.id) } },
      data: {
        status: 'ESTOQUE_GESTOR',
        assignedOrgId: null,
        currentConsumerAccountId: null,
        installedAt: null,
        activationStatus: null,
        parentInventoryId: null,
        updatedBy: session.userId,
      },
    });

    await recordEquipmentMovements(
      tx,
      allRecords.map((record) => ({
        inventoryId: record.id,
        fromStatus: record.status,
        toStatus: 'ESTOQUE_GESTOR',
        fromOrgId: existing.assignedOrgId,
        toOrgId: session.organizationId,
        actorId: session.userId,
        reason: 'Devolução reversa ao Gestor Distribuidor',
      })),
    );

    return { serialNumber: existing.serialNumber, status: 'ESTOQUE_GESTOR' as const, returnedCount: allRecords.length };
  });
}
