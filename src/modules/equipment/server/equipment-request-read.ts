import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { resolveEquipmentRequestDestination } from '../domain/request-rules';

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

export function queryIntegratorRequestsTx(tx: TenantTransaction, organizationId: string) {
  return tx.equipmentRequest.findMany({
    where: { requesterOrgId: organizationId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      ...REQUEST_INCLUDE,
      targetOrg: { select: { id: true, name: true } },
    },
  });
}

export async function listIntegratorRequests(session: Session) {
  assertAuthorized(session, 'equipment:request');
  return executeTenantTransaction(session, 'equipment:request', (tx) =>
    queryIntegratorRequestsTx(tx, session.organizationId),
  );
}

export async function listDistributorSentRequests(session: Session) {
  return listIntegratorRequests(session);
}

export async function listDistributorReceivedRequests(session: Session) {
  assertAuthorized(session, 'equipment:request:manage');

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const whereClause =
      session.role === 'SUPORTE'
        ? { destination: 'GESTOR_DISTRIBUIDOR' as const, deletedAt: null }
        : { destination: 'GESTOR_DISTRIBUIDOR' as const, targetOrgId: session.organizationId, deletedAt: null };

    return tx.equipmentRequest.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        ...REQUEST_INCLUDE,
        requesterOrg: { select: { id: true, name: true } },
      },
    });
  });
}

export async function queryIntegratorRoutingTx(tx: TenantTransaction, organizationId: string) {
  const org = await tx.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      managerId: true,
      manager: { select: { id: true, name: true, isDistributor: true } },
    },
  });
  return resolveEquipmentRequestDestination(org ?? { managerId: null, manager: null });
}

export async function getIntegratorRoutingInfo(session: Session) {
  assertAuthorized(session, 'equipment:request');
  return executeTenantTransaction(session, 'equipment:request', (tx) =>
    queryIntegratorRoutingTx(tx, session.organizationId),
  );
}
