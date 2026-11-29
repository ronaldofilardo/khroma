import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateBatchCreation,
  type BatchProductEntry,
} from '../domain/batch-rules';

type CreateBatchServiceInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly productEntries: readonly BatchProductEntry[];
  readonly notes?: string;
};

/** Cria um lote de equipamentos, já com os seriais recebidos e status inicial. */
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
