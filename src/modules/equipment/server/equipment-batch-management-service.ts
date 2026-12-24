import { ConflictError, ValidationError } from '@/server/errors';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateBatchCreation, type BatchProductEntry } from '../domain/batch-rules';
import { normalizeSerialNumber } from '../domain/batch-serial-dedup-rules';
import { recordEquipmentMovements } from './equipment-movement-ledger';

type CreateBatchServiceInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly supplierInvoiceNumber?: string | null;
  readonly productEntries: readonly BatchProductEntry[];
  readonly notes?: string;
};

async function assertSerialsAvailable(tx: TenantTransaction, serials: readonly string[]): Promise<void> {
  const normalized = serials.map(normalizeSerialNumber);
  if (new Set(normalized).size !== normalized.length) {
    throw new ValidationError('Há números de série duplicados informados neste lote.');
  }
  if (normalized.length === 0 || typeof tx.equipmentInventory.findMany !== 'function') return;
  const duplicates = await tx.equipmentInventory.findMany({
    where: { OR: normalized.map((serial) => ({ serialNumber: { equals: serial, mode: 'insensitive' } })) },
    select: { serialNumber: true },
  });
  if (duplicates.length > 0) {
    throw new ConflictError(`Seriais já cadastrados no sistema: ${duplicates.map((row) => row.serialNumber).join(', ')}.`);
  }
}

async function recordBatchEntryMovements(
  tx: TenantTransaction,
  batchId: string,
  session: Session,
): Promise<void> {
  if (typeof tx.equipmentMovement?.createMany !== 'function') return;
  if (typeof tx.equipmentInventory.findMany !== 'function') return;
  const created = await tx.equipmentInventory.findMany({ where: { batchId }, select: { id: true } });
  await recordEquipmentMovements(
    tx,
    created.map((row) => ({
      inventoryId: row.id,
      fromStatus: null,
      toStatus: 'EM_ESTOQUE',
      toOrgId: session.organizationId,
      actorId: session.userId,
      reason: 'Entrada inicial via cadastro de lote',
    })),
  );
}

/** Cria um lote de equipamentos, já com os seriais recebidos e status inicial. */
export async function createEquipmentBatch(session: Session, input: CreateBatchServiceInput) {
  assertAuthorized(session, 'config:product:manage');
  const validation = validateBatchCreation(input);
  if (!validation.valid) throw new ValidationError(validation.error ?? 'Lote inválido.');
  const totalExpected = input.productEntries.reduce((sum, entry) => sum + entry.quantity, 0);

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.equipmentBatch.findUnique({ where: { code: input.code.trim() }, select: { id: true } });
    if (existing) throw new ConflictError(`Lote com código ${input.code} já existe.`);

    const filledSerials = input.productEntries.flatMap((group) =>
      group.serialNumbers.map(normalizeSerialNumber).filter((serial) => serial.length > 0)
        .map((serial) => ({ serialNumber: serial, productId: group.productId, status: 'EM_ESTOQUE' as const, createdBy: session.userId })),
    );
    await assertSerialsAvailable(tx, filledSerials.map((entry) => entry.serialNumber));

    const filledCount = filledSerials.length;
    const initialStatus = filledCount === 0 ? 'ABERTO' : filledCount >= totalExpected ? 'CONCLUIDO' : 'EM_RECEBIMENTO';
    const batch = await tx.equipmentBatch.create({
      data: {
        code: input.code.trim(),
        supplierId: input.supplierId,
        supplierInvoiceNumber: input.supplierInvoiceNumber?.trim() || null,
        productId: input.productEntries[0]?.productId || null,
        expectedQuantity: totalExpected,
        status: initialStatus,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
    });
    if (filledSerials.length > 0) {
      await tx.equipmentInventory.createMany({ data: filledSerials.map((entry) => ({ ...entry, batchId: batch.id })) });
      await recordBatchEntryMovements(tx, batch.id, session);
    }
    return batch;
  });
}
