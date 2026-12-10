import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { LATEST_DISPATCH_MOVEMENT_INCLUDE, LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

export async function listIntegratorEquipment(session: Session) {
  assertAuthorized(session, 'equipment:receive');

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    return tx.equipmentInventory.findMany({
      where: { assignedOrgId: session.organizationId, parentInventoryId: null },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, code: true, name: true, description: true } },
        batch: { select: { id: true, code: true } },
        distributorOrg: { select: { id: true, name: true } },
        currentConsumerAccount: { select: { id: true, name: true } },
        bundleComponents: { select: { id: true, serialNumber: true } },
        fulfillments: LATEST_FULFILLMENT_INCLUDE,
        movements: LATEST_DISPATCH_MOVEMENT_INCLUDE,
      },
    });
  });
}
