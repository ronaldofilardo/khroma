import { NotFoundError, ValidationError } from '@/server/errors';
import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { reserveDemandAllocationOnScan, type ScanAllocationFeedback } from './demand-allocation-entry-service';

type PersistScanInput = {
  readonly batch: {
    readonly id: string;
    readonly status: string;
    readonly expectedQuantity: number;
    readonly productId: string | null;
    readonly purchaseOrderId?: string | null;
    readonly purchaseOrderLineId?: string | null;
    readonly _count: { readonly inventories: number };
  };
  readonly serial: string;
  readonly productId?: string;
};

export async function persistScannedInventoryAndProgress(
  tx: Prisma.TransactionClient,
  session: Session,
  input: PersistScanInput,
): Promise<{
  readonly inventoryId: string;
  readonly serialNumber: string;
  readonly registeredCount: number;
  readonly expectedQuantity: number;
  readonly isCompleted: boolean;
  readonly allocation: ScanAllocationFeedback | null;
}> {
  const { batch } = input;
  const resolvedProductId = input.productId || batch.productId;
  if (!resolvedProductId) {
    throw new ValidationError('Lote sem produto associado. Selecione o produto de hardware para registrar os seriais.');
  }
  if (typeof tx.product?.findFirst === 'function') {
    const validProduct = await tx.product.findFirst({
      where: { id: resolvedProductId, isHardware: true, active: true, deletedAt: null },
      select: { id: true },
    });
    if (!validProduct) {
      throw new NotFoundError('Produto de hardware selecionado não encontrado ou inativo.');
    }
  }
  if (!batch.productId) {
    await tx.equipmentBatch.update({ where: { id: batch.id }, data: { productId: resolvedProductId, updatedBy: session.userId } });
  }

  const inventory = await tx.equipmentInventory.create({
    data: { serialNumber: input.serial, productId: resolvedProductId, batchId: batch.id, status: 'EM_ESTOQUE', createdBy: session.userId },
  });

  if (typeof tx.equipmentMovement?.createMany === 'function') {
    await recordEquipmentMovements(tx, [{
      inventoryId: inventory.id, fromStatus: null, toStatus: 'EM_ESTOQUE',
      toOrgId: session.organizationId, actorId: session.userId, reason: 'Entrada de serial via scanner de lote',
    }]);
  }

  const allocation = await reserveDemandAllocationOnScan(
    tx, session,
    { id: batch.id, purchaseOrderId: batch.purchaseOrderId ?? null, purchaseOrderLineId: batch.purchaseOrderLineId ?? null },
    inventory.id,
  );

  const newCount = batch._count.inventories + 1;
  const isCompleted = newCount >= batch.expectedQuantity;
  const nextStatus = isCompleted ? 'CONCLUIDO' : 'EM_RECEBIMENTO';
  if (batch.status !== nextStatus) {
    await tx.equipmentBatch.update({ where: { id: batch.id }, data: { status: nextStatus, updatedBy: session.userId } });
  }
  return { inventoryId: inventory.id, serialNumber: inventory.serialNumber, registeredCount: newCount, expectedQuantity: batch.expectedQuantity, isCompleted, allocation };
}
