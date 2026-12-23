import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { LATEST_DISPATCH_MOVEMENT_INCLUDE, LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

export async function listDistributorOperationalStock(session: Session) {
  assertAuthorized(session, 'equipment:request:manage');

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    return tx.equipmentInventory.findMany({
      where: {
        distributorOrgId: session.organizationId,
        parentInventoryId: null,
        status: { in: ['EM_TRANSITO_GESTOR', 'ESTOQUE_GESTOR'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
      include: {
        product: { select: { id: true, code: true, name: true, description: true } },
        batch: { select: { id: true, code: true } },
        assignedOrg: { select: { id: true, name: true } },
        currentConsumerAccount: { select: { id: true, name: true } },
        fulfillments: LATEST_FULFILLMENT_INCLUDE,
        movements: LATEST_DISPATCH_MOVEMENT_INCLUDE,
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

export async function listIntegratorAvailableStock(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.equipmentInventory.findMany({
      where: {
        assignedOrgId: session.organizationId,
        status: 'CONSIGNADO_INTEGRADOR',
        currentConsumerAccountId: null,
        parentInventoryId: null,
      },
      orderBy: { serialNumber: 'asc' },
      take: 500,
      include: {
        product: { select: { id: true, code: true, name: true, description: true } },
        batch: { select: { id: true, code: true } },
        bundleComponents: { select: { serialNumber: true }, orderBy: { serialNumber: 'asc' } },
        fulfillments: {
          orderBy: { dispatchedAt: 'desc' },
          take: 1,
          select: {
            request: {
              select: {
                requestCode: true,
                consumerAccountId: true,
                contractItemId: true,
                originRequest: { select: { consumerAccountId: true, contractItemId: true } },
              },
            },
          },
        },
      },
    });
  });
}

export function queryHardwareProductsTx(tx: TenantTransaction) {
  return tx.product.findMany({
    where: { isHardware: true, active: true, deletedAt: null },
    select: { id: true, code: true, name: true, description: true },
    orderBy: { code: 'asc' },
  });
}

export async function listHardwareProducts(session: Session) {
  assertAuthorized(session, 'config:read');
  return executeTenantTransaction(session, 'config:read', (tx) => queryHardwareProductsTx(tx));
}

export function queryIntegratorConsumersTx(tx: TenantTransaction, organizationId: string) {
  return tx.consumerAccount.findMany({
    where: { organizationId, deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}

export async function listIntegratorConsumers(session: Session) {
  assertAuthorized(session, 'conta:read');
  return executeTenantTransaction(session, 'conta:read', (tx) =>
    queryIntegratorConsumersTx(tx, session.organizationId),
  );
}
