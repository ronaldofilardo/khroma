import type { TenantTransaction } from '@/server/tenant-transaction';
import type { SupplierExportDocument } from '../domain/purchase-order-export-rules';
import type { PurchaseOrderDto } from './demand-consolidation-types';

export async function queryPurchaseOrdersTx(
  tx: TenantTransaction,
  limit = 100,
): Promise<PurchaseOrderDto[]> {
  const orders = await tx.purchaseOrder.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      code: true,
      supplierId: true,
      status: true,
      notes: true,
      sentAt: true,
      createdAt: true,
      supplier: { select: { name: true } },
      lines: {
        orderBy: { product: { name: 'asc' } },
        select: {
          id: true,
          productId: true,
          quantity: true,
          receivedQuantity: true,
          product: { select: { code: true, name: true } },
          _count: { select: { batches: true } },
          allocations: {
            where: { status: { in: ['PREVISTA', 'RESERVADA'] } },
            select: { status: true },
          },
        },
      },
    },
  });

  return orders.map((order) => ({
    id: order.id,
    code: order.code,
    supplierId: order.supplierId,
    supplierName: order.supplier.name,
    status: order.status,
    notes: order.notes,
    sentAtIso: order.sentAt ? order.sentAt.toISOString() : null,
    createdAtIso: order.createdAt.toISOString(),
    lines: order.lines.map((line) => ({
      id: line.id,
      productId: line.productId,
      productCode: line.product.code,
      productName: line.product.name,
      quantity: line.quantity,
      receivedQuantity: line.receivedQuantity,
      batchCount: line._count.batches,
      reservedCount: line.allocations.filter((al) => al.status === 'RESERVADA').length,
      plannedCount: line.allocations.filter((al) => al.status === 'PREVISTA').length,
    })),
  }));
}

/**
 * Consulta estritamente sigilosa para exportação ao fornecedor.
 * Nunca faz join com demandAllocations, equipmentRequests, organizations ou consumerAccounts.
 */
export async function queryPurchaseOrderForSupplierExportTx(
  tx: TenantTransaction,
  purchaseOrderId: string,
): Promise<SupplierExportDocument | null> {
  const order = await tx.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, deletedAt: null },
    select: {
      code: true,
      createdAt: true,
      notes: true,
      supplier: { select: { name: true } },
      lines: {
        orderBy: { product: { code: 'asc' } },
        select: {
          quantity: true,
          product: { select: { code: true, name: true } },
        },
      },
    },
  });
  if (!order) return null;

  return {
    code: order.code,
    supplierName: order.supplier.name,
    issuedAtIso: order.createdAt.toISOString(),
    notes: order.notes,
    lines: order.lines.map((line) => ({
      productCode: line.product.code,
      productName: line.product.name,
      quantity: line.quantity,
    })),
  };
}
