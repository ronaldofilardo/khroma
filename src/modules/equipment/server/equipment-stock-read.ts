import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';

export async function listBatches(session: Session) {
  assertAuthorized(session, 'equipment:stock-read');

  return executeTenantTransaction(session, 'equipment:stock-read', async (tx) => {
    return tx.equipmentBatch.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        supplier: { select: { id: true, name: true } },
        product: { select: { id: true, code: true, name: true, description: true } },
        inventories: {
          select: {
            id: true,
            status: true,
            serialNumber: true,
            distributorOrgId: true,
            assignedOrgId: true,
            product: { select: { id: true, code: true, name: true, description: true } },
          },
        },
      },
    });
  });
}

export async function listCentralAvailableStock(session: Session) {
  assertAuthorized(session, 'equipment:stock-read');

  return executeTenantTransaction(session, 'equipment:stock-read', async (tx) => {
    return tx.equipmentInventory.findMany({
      where: { status: { in: ['EM_ESTOQUE', 'ESTOQUE_GESTOR', 'EM_TRANSITO_GESTOR'] } },
      orderBy: { createdAt: 'desc' },
      take: 1000,
      include: {
        batch: { select: { id: true, code: true, supplierInvoiceNumber: true } },
        product: { select: { id: true, code: true, name: true, description: true } },
        distributorOrg: { select: { id: true, name: true } },
        assignedOrg: { select: { id: true, name: true } },
        currentConsumerAccount: { select: { id: true, name: true } },
        fulfillments: LATEST_FULFILLMENT_INCLUDE,
      },
    });
  });
}

export async function getStockFormData(session: Session) {
  assertAuthorized(session, 'equipment:stock-read');

  return executeTenantTransaction(session, 'equipment:stock-read', async (tx) => {
    const [suppliers, products, distributors] = await Promise.all([
      tx.responsibleCompany.findMany({
        where: { deletedAt: null, active: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      tx.product.findMany({
        where: { deletedAt: null, isHardware: true, hasComodato: true },
        select: {
          id: true,
          code: true,
          name: true,
          description: true,
          companyLinks: {
            where: { validTo: null },
            select: { companyId: true },
          },
        },
        orderBy: { name: 'asc' },
      }),
      tx.organization.findMany({
        where: { deletedAt: null, isDistributor: true },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return { suppliers, products, distributors };
  });
}
