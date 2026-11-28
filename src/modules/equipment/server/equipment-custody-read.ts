import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export async function listDistributorEquipment(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.equipmentInventory.findMany({
      where: { distributorOrgId: session.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, code: true, name: true, description: true } },
        batch: { select: { id: true, code: true } },
        assignedOrg: { select: { id: true, name: true } },
        currentConsumerAccount: { select: { id: true, name: true } },
      },
    });
  });
}

export async function listGestorIntegrators(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  });
}

export async function listIntegratorEquipment(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const installed = await tx.equipmentInventory.findMany({
      where: { assignedOrgId: session.organizationId, status: 'INSTALADO' },
      select: { id: true, serialNumber: true, currentConsumerAccountId: true },
    });

    for (const inv of installed) {
      if (!inv.currentConsumerAccountId) {
        await tx.equipmentInventory.update({
          where: { id: inv.id },
          data: { status: 'CONSIGNADO_INTEGRADOR', currentConsumerAccountId: null, installedAt: null },
        });
        continue;
      }
      const activeContract = await tx.contractItem.findFirst({
        where: {
          organizationId: session.organizationId,
          consumerAccountId: inv.currentConsumerAccountId,
          serialNumber: inv.serialNumber,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!activeContract) {
        await tx.equipmentInventory.update({
          where: { id: inv.id },
          data: { status: 'CONSIGNADO_INTEGRADOR', currentConsumerAccountId: null, installedAt: null },
        });
      }
    }

    return tx.equipmentInventory.findMany({
      where: { assignedOrgId: session.organizationId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, code: true, name: true, description: true } },
        batch: { select: { id: true, code: true } },
        distributorOrg: { select: { id: true, name: true } },
        currentConsumerAccount: { select: { id: true, name: true } },
        bundleComponents: { select: { id: true, serialNumber: true } },
      },
    });
  });
}

export async function listIntegratorAvailableStock(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.equipmentInventory.findMany({
      where: {
        assignedOrgId: session.organizationId,
        status: 'CONSIGNADO_INTEGRADOR',
        currentConsumerAccountId: null,
      },
      orderBy: { serialNumber: 'asc' },
      include: {
        product: { select: { id: true, code: true, name: true, description: true } },
        batch: { select: { id: true, code: true } },
      },
    });
  });
}

export async function listHardwareProducts(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.product.findMany({
      where: { isHardware: true, active: true, deletedAt: null },
      select: { id: true, code: true, name: true, description: true },
      orderBy: { code: 'asc' },
    });
  });
}

export async function listIntegratorConsumers(session: Session) {
  assertAuthorized(session, 'conta:read');

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    return tx.consumerAccount.findMany({
      where: { organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  });
}
