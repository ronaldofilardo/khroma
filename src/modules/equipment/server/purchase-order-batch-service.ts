import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ConflictError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';

/** Gera um lote físico de entrada vinculado a uma linha do pedido ao fornecedor (1 lote por produto/linha). */
export async function createBatchForPurchaseOrderLine(
  session: Session,
  input: { readonly purchaseOrderLineId: string; readonly supplierInvoiceNumber?: string },
) {
  assertAuthorized(session, 'equipment:purchase-order:manage');

  return executeTenantTransaction(session, 'equipment:purchase-order:manage', async (tx) => {
    const line = await tx.purchaseOrderLine.findUnique({
      where: { id: input.purchaseOrderLineId },
      select: {
        id: true,
        quantity: true,
        receivedQuantity: true,
        productId: true,
        product: { select: { code: true, name: true } },
        purchaseOrder: { select: { id: true, code: true, supplierId: true, status: true, deletedAt: true } },
      },
    });
    if (!line || line.purchaseOrder.deletedAt) throw new NotFoundError('Linha de pedido ao fornecedor não encontrada.');
    if (line.purchaseOrder.status === 'CANCELADO') {
      throw new ConflictError('Não é possível gerar lote para pedido cancelado.');
    }

    const remaining = Math.max(1, line.quantity - line.receivedQuantity);
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const batchCode = `${line.purchaseOrder.code}-${line.product.code}-${suffix}`;

    const batch = await tx.equipmentBatch.create({
      data: {
        code: batchCode,
        supplierId: line.purchaseOrder.supplierId,
        productId: line.productId,
        purchaseOrderId: line.purchaseOrder.id,
        purchaseOrderLineId: line.id,
        supplierInvoiceNumber: input.supplierInvoiceNumber?.trim() || null,
        status: 'ABERTO',
        expectedQuantity: remaining,
        notes: `Gerado a partir do pedido ${line.purchaseOrder.code}`,
        createdBy: session.userId,
        updatedBy: session.userId,
      },
      select: { id: true, code: true, expectedQuantity: true, purchaseOrderId: true, purchaseOrderLineId: true },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_BATCH_FROM_PURCHASE_ORDER_LINE',
      entityType: 'EquipmentBatch',
      entityId: batch.id,
      after: { code: batch.code, purchaseOrderId: line.purchaseOrder.id, purchaseOrderLineId: line.id },
    });
    return batch;
  });
}
