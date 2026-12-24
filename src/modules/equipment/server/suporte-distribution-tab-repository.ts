import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { queryScopedComodatoChargesTx } from '@/modules/billing/server/comodato-admin-read';
import { LATEST_FULFILLMENT_INCLUDE } from './equipment-fulfillment-select';
import { querySuporteDispatchRequestsTx } from './suporte-request-read';

export async function queryStockFormDataTx(tx: TenantTransaction) {
  const [suppliers, products, distributors] = await Promise.all([
    tx.responsibleCompany.findMany({ where: { deletedAt: null, active: true }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    tx.product.findMany({
      where: { deletedAt: null, active: true, isHardware: true },
      select: { id: true, code: true, name: true, description: true, companyLinks: { where: { validTo: null }, select: { companyId: true } } },
      orderBy: { name: 'asc' },
    }),
    tx.organization.findMany({ where: { deletedAt: null, isDistributor: true }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
  ]);
  return { suppliers, products, distributors };
}

export async function queryBatchCodesTx(tx: TenantTransaction): Promise<string[]> {
  const rows = await tx.equipmentBatch.findMany({ select: { code: true }, orderBy: { code: 'asc' }, take: 200 });
  return rows.map((row) => row.code);
}

export async function queryBatchesPaginatedTx(
  tx: TenantTransaction,
  options: { readonly page?: number; readonly pageSize?: number } = {},
) {
  const pageSize = Math.min(Math.max(options.pageSize ?? 30, 1), 100);
  const page = Math.max(options.page ?? 1, 1);
  const [rows, totalCount] = await Promise.all([
    tx.equipmentBatch.findMany({
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
      select: {
        id: true, code: true, supplierInvoiceNumber: true, status: true, expectedQuantity: true, receivedAt: true, notes: true,
        supplier: { select: { id: true, name: true } }, product: { select: { id: true, code: true, name: true } }, _count: { select: { inventories: true } },
      },
    }),
    tx.equipmentBatch.count(),
  ]);
  const batchIds = rows.map((row) => row.id);
  const statusCounts = batchIds.length
    ? await tx.equipmentInventory.groupBy({ by: ['batchId', 'status'], where: { batchId: { in: batchIds } }, _count: { _all: true } })
    : [];
  const centralByBatch = new Map<string, number>();
  for (const row of statusCounts) {
    if (row.batchId && row.status === 'EM_ESTOQUE') centralByBatch.set(row.batchId, row._count._all);
  }
  return {
    rows: rows.map(({ _count, ...batch }) => ({ ...batch, totalCount: _count.inventories, centralCount: centralByBatch.get(batch.id) ?? 0, inventories: [] })),
    totalCount, page, pageSize,
  };
}

export function queryBatchSerialsTx(tx: TenantTransaction, batchId: string, limit = 1000) {
  return tx.equipmentInventory.findMany({
    where: { batchId }, orderBy: { createdAt: 'asc' }, take: limit,
    select: { id: true, status: true, serialNumber: true, distributorOrgId: true, assignedOrgId: true, product: { select: { id: true, code: true, name: true } } },
  });
}

function queryCentralAvailableStockTx(tx: TenantTransaction, limit = 1000) {
  return tx.equipmentInventory.findMany({
    where: { status: 'EM_ESTOQUE', parentInventoryId: null },
    orderBy: { createdAt: 'asc' },
    take: limit,
    include: {
      batch: { select: { id: true, code: true, supplierInvoiceNumber: true } },
      product: { select: { id: true, code: true, name: true, description: true } },
      distributorOrg: { select: { id: true, name: true } },
      assignedOrg: { select: { id: true, name: true } },
      currentConsumerAccount: { select: { id: true, name: true } },
      demandAllocation: { select: { status: true, equipmentRequestId: true } },
      fulfillments: LATEST_FULFILLMENT_INCLUDE,
    },
  });
}

export async function queryDistributorHeldStockCountsTx(tx: TenantTransaction): Promise<Record<string, number>> {
  const rows = await tx.equipmentInventory.groupBy({
    by: ['distributorOrgId'],
    where: { status: { in: ['ESTOQUE_GESTOR', 'EM_TRANSITO_GESTOR'] }, parentInventoryId: null, distributorOrgId: { not: null } },
    _count: { _all: true },
  });
  const counts: Record<string, number> = {};
  for (const row of rows) {
    if (row.distributorOrgId) counts[row.distributorOrgId] = row._count._all;
  }
  return counts;
}

export async function queryIncomingPoCountsByProductTx(tx: TenantTransaction): Promise<Record<string, number>> {
  if (typeof tx.purchaseOrderLine?.findMany !== 'function') return {};
  const lines = await tx.purchaseOrderLine.findMany({
    where: { purchaseOrder: { deletedAt: null, status: { in: ['ENVIADO', 'RECEBIMENTO_PARCIAL'] } } },
    select: { productId: true, quantity: true, receivedQuantity: true },
  });
  const counts: Record<string, number> = {};
  for (const line of lines) {
    const pending = Math.max(0, line.quantity - line.receivedQuantity);
    if (pending > 0) counts[line.productId] = (counts[line.productId] ?? 0) + pending;
  }
  return counts;
}

export async function querySuporteDispatchTabTx(
  tx: TenantTransaction,
  session: Session,
  options: { readonly page?: number; readonly pageSize?: number } = {},
) {
  const [availableStock, requests, comodatoBoletos, distributorHeldStock, incomingByProduct] = await Promise.all([
    queryCentralAvailableStockTx(tx, 1000),
    querySuporteDispatchRequestsTx(tx, { page: options.page ?? 1, pageSize: options.pageSize ?? 50 }),
    queryScopedComodatoChargesTx(tx, session),
    queryDistributorHeldStockCountsTx(tx),
    queryIncomingPoCountsByProductTx(tx),
  ]);
  return { availableStock, requests, comodatoBoletos, distributorHeldStock, incomingByProduct };
}
