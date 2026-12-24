import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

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

export function queryIntegratorConsumersTx(tx: TenantTransaction, organizationId: string) {
  return tx.consumerAccount.findMany({
    where: { organizationId, deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}
