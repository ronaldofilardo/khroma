import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';

export async function syncContractItemsToBlocked(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  reason: string,
): Promise<void> {
  const foundServices = await tx.contractItem.findMany({
    where: {
      consumerAccountId,
      activationStatus: 'ATIVO',
      deletedAt: null,
    },
    select: {
      id: true,
      serialNumber: true,
      parentItem: { select: { serialNumber: true } },
    },
  });
  const activeServices = Array.isArray(foundServices) ? foundServices : [];

  for (const service of activeServices) {
    await tx.contractItem.update({
      where: { id: service.id, organizationId },
      data: { activationStatus: 'BLOQUEADO' },
    });
    const serial = service.serialNumber?.trim() || service.parentItem?.serialNumber?.trim() || '';
    if (serial !== '') {
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: serial, assignedOrgId: organizationId },
        data: { activationStatus: 'BLOQUEADO' },
      });
    }
    await recordAudit(tx, null, organizationId, {
      action: 'BLOCK_CONTRACT_ITEM',
      entityType: 'ContractItem',
      entityId: service.id,
      before: { activationStatus: 'ATIVO' },
      after: { activationStatus: 'BLOQUEADO', reason },
    });
  }
}

export async function syncContractItemsToActive(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  reason: string,
): Promise<void> {
  const foundServices = await tx.contractItem.findMany({
    where: {
      consumerAccountId,
      activationStatus: 'BLOQUEADO',
      paymentConfirmedAt: { not: null },
      deletedAt: null,
    },
    select: {
      id: true,
      serialNumber: true,
      parentItem: { select: { serialNumber: true } },
    },
  });
  const blockedServices = Array.isArray(foundServices) ? foundServices : [];

  for (const service of blockedServices) {
    await tx.contractItem.update({
      where: { id: service.id, organizationId },
      data: { activationStatus: 'ATIVO' },
    });
    const serial = service.serialNumber?.trim() || service.parentItem?.serialNumber?.trim() || '';
    if (serial !== '') {
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: serial, assignedOrgId: organizationId },
        data: { activationStatus: 'ATIVO' },
      });
    }
    await recordAudit(tx, null, organizationId, {
      action: 'UNBLOCK_CONTRACT_ITEM',
      entityType: 'ContractItem',
      entityId: service.id,
      before: { activationStatus: 'BLOQUEADO' },
      after: { activationStatus: 'ATIVO', reason },
    });
  }
}
