import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { LATEST_DISPATCH_MOVEMENT_INCLUDE, LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

const CUSTODY_INCLUDE = {
  product: { select: { id: true, code: true, name: true, description: true } },
  batch: { select: { id: true, code: true } },
  distributorOrg: { select: { id: true, name: true } },
  currentConsumerAccount: { select: { id: true, name: true } },
  bundleComponents: { select: { id: true, serialNumber: true } },
  fulfillments: LATEST_FULFILLMENT_INCLUDE,
  movements: LATEST_DISPATCH_MOVEMENT_INCLUDE,
} as const;

export function queryIntegratorInTransitTx(tx: TenantTransaction, organizationId: string) {
  return tx.equipmentInventory.findMany({
    where: {
      assignedOrgId: organizationId,
      parentInventoryId: null,
      status: 'EM_TRANSITO_INTEGRADOR',
    },
    orderBy: { createdAt: 'desc' },
    include: CUSTODY_INCLUDE,
  });
}

export async function listIntegratorInTransitEquipment(session: Session) {
  assertAuthorized(session, 'equipment:receive');

  return executeTenantTransaction(session, 'equipment:receive', (tx) =>
    queryIntegratorInTransitTx(tx, session.organizationId),
  );
}
