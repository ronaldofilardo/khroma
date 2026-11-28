import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateBatchCreation,
  validateCentralDispatch,
  type BatchProductEntry,
} from '../domain/batch-rules';
import {
  validateOpenBatchCreation,
  type OpenBatchProductEntry,
} from '../domain/open-batch-rules';

export type CreateBatchServiceInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly productEntries: readonly BatchProductEntry[];
  readonly notes?: string;
};

export type CreateOpenBatchServiceInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly productEntries: readonly OpenBatchProductEntry[];
  readonly notes?: string;
};

export async function createOpenEquipmentBatch(session: Session, input: CreateOpenBatchServiceInput) {
  assertAuthorized(session, 'config:product:manage');
  const validation = validateOpenBatchCreation(input);
  if (!validation.valid) throw new Error(validation.error);

  const totalExpected = input.productEntries.reduce((sum, entry) => sum + entry.quantity, 0);

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.equipmentBatch.findUnique({
      where: { code: input.code.trim() },
      select: { id: true },
    });
    if (existing) throw new Error(`Lote com código ${input.code} já existe.`);

    return tx.equipmentBatch.create({
      data: {
        code: input.code.trim(),
        supplierId: input.supplierId,
        productId: input.productEntries[0]?.productId || null,
        expectedQuantity: totalExpected,
        status: 'ABERTO',
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
    });
  });
}

export async function createEquipmentBatch(session: Session, input: CreateBatchServiceInput) {
  assertAuthorized(session, 'config:product:manage');
  const validation = validateBatchCreation(input);
  if (!validation.valid) throw new Error(validation.error);

  const totalExpected = input.productEntries.reduce((sum, entry) => sum + entry.quantity, 0);

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.equipmentBatch.findUnique({
      where: { code: input.code.trim() },
      select: { id: true },
    });
    if (existing) throw new Error(`Lote com código ${input.code} já existe.`);

    const filledSerials = input.productEntries.flatMap((group) =>
      group.serialNumbers
        .map((serial) => serial.trim())
        .filter((serial) => serial.length > 0)
        .map((serial) => ({
          serialNumber: serial,
          productId: group.productId,
          status: 'EM_ESTOQUE' as const,
          createdBy: session.userId,
        })),
    );

    const filledCount = filledSerials.length;
    const initialStatus =
      filledCount === 0
        ? 'ABERTO'
        : filledCount >= totalExpected
          ? 'CONCLUIDO'
          : 'EM_RECEBIMENTO';

    const batch = await tx.equipmentBatch.create({
      data: {
        code: input.code.trim(),
        supplierId: input.supplierId,
        productId: input.productEntries[0]?.productId || null,
        expectedQuantity: totalExpected,
        status: initialStatus,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
    });

    if (filledSerials.length > 0) {
      await tx.equipmentInventory.createMany({
        data: filledSerials.map((entry) => ({ ...entry, batchId: batch.id })),
        skipDuplicates: true,
      });
    }

    return batch;
  });
}

export async function dispatchCentralStockToDistributor(
  session: Session,
  input: { readonly serialNumbers: readonly string[]; readonly distributorOrgId: string },
) {
  assertAuthorized(session, 'config:product:manage');

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const distributor = await tx.organization.findUnique({
      where: { id: input.distributorOrgId },
      select: { id: true, isDistributor: true },
    });
    const validation = validateCentralDispatch({
      distributor,
      currentStatus: 'EM_ESTOQUE',
    });
    if (!validation.valid) throw new Error(validation.error);

    return tx.equipmentInventory.updateMany({
      where: {
        serialNumber: { in: [...input.serialNumbers] },
        status: 'EM_ESTOQUE',
      },
      data: {
        distributorOrgId: input.distributorOrgId,
        status: 'EM_TRANSITO_GESTOR',
        updatedBy: session.userId,
      },
    });
  });
}
