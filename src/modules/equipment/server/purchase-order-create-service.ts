import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { planUnitAllocationsForLine } from '../domain/demand-allocation-rules';

const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid(),
  notes: z.string().max(1000).optional(),
  lines: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().min(1).max(10000),
      }),
    )
    .min(1),
});

function buildPurchaseOrderCode(): string {
  const year = new Date().getUTCFullYear();
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `PO-${year}-${suffix}`;
}

/** Cria pedido de compra ao fornecedor agrupando múltiplos produtos e alocando demanda em FIFO. */
export async function createPurchaseOrder(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'equipment:purchase-order:manage');
  const parsed = createPurchaseOrderSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para pedido ao fornecedor.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'equipment:purchase-order:manage', async (tx) => {
    const supplier = await tx.responsibleCompany.findFirst({
      where: { id: input.supplierId, deletedAt: null, active: true },
      select: { id: true, name: true },
    });
    if (!supplier) throw new ValidationError('Fornecedor não encontrado ou inativo.');

    const productIds = input.lines.map((line) => line.productId);
    if (typeof tx.$executeRaw === 'function') {
      const sortedIds = [...new Set(productIds)].sort();
      for (const productId of sortedIds) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('po-alloc:' || ${productId}))`;
      }
    }
    const pendingRequests = await tx.equipmentRequest.findMany({
      where: { destination: 'SUPORTE_CENTRAL', status: 'PENDENTE', isKit: false, deletedAt: null, productId: { in: productIds } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: {
        id: true, productId: true, quantity: true, createdAt: true,
        _count: { select: { fulfillments: true } },
        demandAllocations: { where: { status: { in: ['PREVISTA', 'RESERVADA'] } }, select: { id: true } },
      },
    });

    const createdOrder = await tx.purchaseOrder.create({
      data: {
        code: buildPurchaseOrderCode(),
        supplierId: supplier.id,
        status: 'RASCUNHO',
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
        updatedBy: session.userId,
        lines: { create: input.lines.map((line) => ({ productId: line.productId, quantity: line.quantity })) },
      },
      select: { id: true, code: true, status: true, lines: { select: { id: true, productId: true, quantity: true } } },
    });

    for (const line of createdOrder.lines) {
      const allocatable = pendingRequests
        .filter((req) => req.productId === line.productId)
        .map((req) => ({
          requestId: req.id,
          createdAt: req.createdAt,
          unallocatedQuantity: Math.max(0, req.quantity - req._count.fulfillments - req.demandAllocations.length),
        }));
      const slots = planUnitAllocationsForLine(allocatable, line.quantity);
      if (slots.length > 0) {
        await tx.demandAllocation.createMany({
          data: slots.map((slot) => ({
            purchaseOrderLineId: line.id,
            equipmentRequestId: slot.equipmentRequestId,
            priorityRank: slot.priorityRank,
            status: 'PREVISTA',
            createdBy: session.userId,
            updatedBy: session.userId,
          })),
        });
      }
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_PURCHASE_ORDER',
      entityType: 'PurchaseOrder',
      entityId: createdOrder.id,
      after: { code: createdOrder.code, supplierId: supplier.id, lineCount: createdOrder.lines.length },
    });

    return createdOrder;
  });
}
