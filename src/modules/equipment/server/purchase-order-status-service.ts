import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ConflictError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';

/** Marca pedido ao fornecedor como ENVIADO (passa a compor a coluna "A caminho"). */
export async function markPurchaseOrderSent(session: Session, purchaseOrderId: string) {
  assertAuthorized(session, 'equipment:purchase-order:manage');
  return executeTenantTransaction(session, 'equipment:purchase-order:manage', async (tx) => {
    const order = await tx.purchaseOrder.findFirst({
      where: { id: purchaseOrderId, deletedAt: null },
      select: { id: true, code: true, status: true },
    });
    if (!order) throw new NotFoundError('Pedido ao fornecedor não encontrado.');
    if (order.status !== 'RASCUNHO') {
      throw new ConflictError('Apenas pedidos em rascunho podem ser marcados como enviados.');
    }

    const transitioned = await tx.purchaseOrder.updateMany({
      where: { id: order.id, status: 'RASCUNHO' },
      data: { status: 'ENVIADO', sentAt: new Date(), updatedBy: session.userId },
    });
    if (transitioned.count !== 1) {
      throw new ConflictError('Apenas pedidos em rascunho podem ser marcados como enviados.');
    }
    const updated = { id: order.id, code: order.code, status: 'ENVIADO' as const, sentAt: new Date() };
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'SEND_PURCHASE_ORDER',
      entityType: 'PurchaseOrder',
      entityId: order.id,
      before: { status: order.status },
      after: { status: updated.status },
    });
    return updated;
  });
}

/** Cancela pedido ao fornecedor e cancela suas alocações previstas (sem entrada física). */
export async function cancelPurchaseOrder(session: Session, purchaseOrderId: string) {
  assertAuthorized(session, 'equipment:purchase-order:manage');
  return executeTenantTransaction(session, 'equipment:purchase-order:manage', async (tx) => {
    const order = await tx.purchaseOrder.findFirst({
      where: { id: purchaseOrderId, deletedAt: null },
      select: { id: true, code: true, status: true, lines: { select: { id: true, receivedQuantity: true } } },
    });
    if (!order) throw new NotFoundError('Pedido ao fornecedor não encontrado.');
    if (order.status === 'CANCELADO' || order.status === 'RECEBIDO') {
      throw new ConflictError('Este pedido não pode mais ser cancelado.');
    }
    if (order.lines.some((line) => line.receivedQuantity > 0)) {
      throw new ConflictError('Não é possível cancelar pedido que já possui unidades recebidas.');
    }

    const canceled = await tx.purchaseOrder.updateMany({
      where: {
        id: order.id,
        status: { in: ['RASCUNHO', 'ENVIADO'] },
        lines: { every: { receivedQuantity: 0 } },
      },
      data: { status: 'CANCELADO', updatedBy: session.userId },
    });
    if (canceled.count !== 1) {
      throw new ConflictError('Não é possível cancelar este pedido após recebimento ou encerramento.');
    }
    const lineIds = order.lines.map((line) => line.id);
    if (lineIds.length > 0) {
      await tx.demandAllocation.updateMany({
        where: { purchaseOrderLineId: { in: lineIds }, status: 'PREVISTA' },
        data: { status: 'CANCELADA', updatedBy: session.userId },
      });
    }
    const updated = { id: order.id, code: order.code, status: 'CANCELADO' as const };
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CANCEL_PURCHASE_ORDER',
      entityType: 'PurchaseOrder',
      entityId: order.id,
      before: { status: order.status },
      after: { status: 'CANCELADO' },
    });
    return updated;
  });
}

/** Atualiza a prioridade manual de uma alocação prevista (menor número entra primeiro). */
export async function updateAllocationPriority(
  session: Session,
  allocationId: string,
  priorityRank: number,
) {
  assertAuthorized(session, 'equipment:purchase-order:manage');
  const safeRank = Math.max(-1000, Math.min(1000, Math.trunc(priorityRank)));
  return executeTenantTransaction(session, 'equipment:purchase-order:manage', async (tx) => {
    const updated = await tx.demandAllocation.updateMany({
      where: { id: allocationId, status: 'PREVISTA' },
      data: { priorityRank: safeRank, updatedBy: session.userId },
    });
    if (updated.count !== 1) throw new NotFoundError('Alocação prevista não encontrada.');
    return { id: allocationId, priorityRank: safeRank };
  });
}
