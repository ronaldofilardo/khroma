import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { LATEST_DISPATCH_MOVEMENT_INCLUDE, LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

const REQUEST_INCLUDE = {
  product: { select: { id: true, code: true, name: true } },
  consumerAccount: { select: { id: true, name: true } },
  contractItem: {
    select: {
      id: true,
      equipmentKitId: true,
      equipmentKit: { select: { name: true } },
    },
  },
  kitCameraProduct: { select: { id: true, code: true, name: true } },
  originRequest: { select: { id: true, requestCode: true } },
  escalatedRequests: {
    where: { deletedAt: null },
    select: { id: true, requestCode: true, status: true, quantity: true, _count: { select: { fulfillments: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
  fulfillments: { select: { inventory: { select: { serialNumber: true, status: true } } } },
  _count: { select: { fulfillments: true } },
};

export function queryGestorIntegratorsTx(tx: TenantTransaction, managerOrgId: string) {
  return tx.organization.findMany({
    where: { managerId: managerOrgId, deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}

export function queryDistributorOperationalStockTx(
  tx: TenantTransaction,
  distributorOrgId: string,
  limit = 150,
) {
  return tx.equipmentInventory.findMany({
    where: {
      distributorOrgId,
      parentInventoryId: null,
      status: { in: ['EM_TRANSITO_GESTOR', 'ESTOQUE_GESTOR'] },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      product: { select: { id: true, code: true, name: true, description: true } },
      batch: { select: { id: true, code: true } },
      assignedOrg: { select: { id: true, name: true } },
      currentConsumerAccount: { select: { id: true, name: true } },
      fulfillments: LATEST_FULFILLMENT_INCLUDE,
      movements: LATEST_DISPATCH_MOVEMENT_INCLUDE,
    },
  });
}

export function queryDistributorReceivedRequestsTx(
  tx: TenantTransaction,
  session: Session,
  options: { readonly page?: number; readonly pageSize?: number } = {},
) {
  const pageSize = Math.min(Math.max(options.pageSize ?? 50, 1), 100);
  const page = Math.max(options.page ?? 1, 1);
  const whereClause =
    session.role === 'SUPORTE'
      ? { destination: 'GESTOR_DISTRIBUIDOR' as const, deletedAt: null }
      : { destination: 'GESTOR_DISTRIBUIDOR' as const, targetOrgId: session.organizationId, deletedAt: null };

  return tx.equipmentRequest.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      ...REQUEST_INCLUDE,
      requesterOrg: { select: { id: true, name: true } },
    },
  });
}

export function queryDistributorSentRequestsTx(
  tx: TenantTransaction,
  organizationId: string,
  options: { readonly page?: number; readonly pageSize?: number } = {},
) {
  const pageSize = Math.min(Math.max(options.pageSize ?? 50, 1), 100);
  const page = Math.max(options.page ?? 1, 1);
  return tx.equipmentRequest.findMany({
    where: { requesterOrgId: organizationId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      ...REQUEST_INCLUDE,
      targetOrg: { select: { id: true, name: true } },
    },
  });
}

export async function queryDistributorReceivedTabTx(
  tx: TenantTransaction,
  session: Session,
  options: { readonly page?: number; readonly pageSize?: number } = {},
) {
  const [receivedRequests, operationalStock] = await Promise.all([
    queryDistributorReceivedRequestsTx(tx, session, options),
    queryDistributorOperationalStockTx(tx, session.organizationId, 150),
  ]);
  return { receivedRequests, operationalStock };
}
