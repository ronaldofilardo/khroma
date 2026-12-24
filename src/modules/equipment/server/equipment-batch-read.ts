import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export async function listOpenBatchesForScanner(session: Session) {
  assertAuthorized(session, 'equipment:stock-entry');

  return executeTenantTransaction(session, 'equipment:stock-entry', async (tx) => {
    return tx.equipmentBatch.findMany({
      where: {
        status: { in: ['ABERTO', 'EM_RECEBIMENTO'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        supplier: { select: { id: true, name: true } },
        product: { select: { id: true, code: true, name: true } },
        inventories: {
          select: { id: true, serialNumber: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 200,
        },
      },
    });
  });
}

export async function getBatchForScanner(session: Session, batchId: string) {
  assertAuthorized(session, 'equipment:stock-entry');

  return executeTenantTransaction(session, 'equipment:stock-entry', async (tx) => {
    return tx.equipmentBatch.findUnique({
      where: { id: batchId },
      include: {
        supplier: { select: { id: true, name: true } },
        product: { select: { id: true, code: true, name: true } },
        inventories: {
          select: { id: true, serialNumber: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 200,
        },
      },
    });
  });
}

/** Catálogo mínimo de hardware para o scanner (sem preços, splits ou nomes de parceiros). */
export async function listHardwareCatalogOptionsForScanner(
  session: Session,
): Promise<{ readonly id: string; readonly code: string; readonly name: string }[]> {
  assertAuthorized(session, 'equipment:catalog-min');

  return executeTenantTransaction(session, 'equipment:catalog-min', async (tx) => {
    return tx.product.findMany({
      where: { isHardware: true, active: true, deletedAt: null },
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    });
  });
}
