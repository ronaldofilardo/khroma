import { ConflictError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateOpenBatchCreation,
  type OpenBatchProductEntry,
} from '../domain/open-batch-rules';

type CreateOpenBatchServiceInput = {
  readonly code: string;
  readonly supplierId: string;
  readonly supplierInvoiceNumber?: string | null;
  readonly productEntries: readonly OpenBatchProductEntry[];
  readonly notes?: string;
};

/** Abre um lote de equipamentos sem serial preenchido (recebimento posterior). */
export async function createOpenEquipmentBatch(
  session: Session,
  input: CreateOpenBatchServiceInput,
) {
  assertAuthorized(session, 'config:product:manage');
  const validation = validateOpenBatchCreation(input);
  if (!validation.valid) throw new ValidationError(validation.error ?? 'Lote inválido.');

  const totalExpected = input.productEntries.reduce((sum, entry) => sum + entry.quantity, 0);

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.equipmentBatch.findUnique({
      where: { code: input.code.trim() },
      select: { id: true },
    });
    if (existing) throw new ConflictError(`Lote com código ${input.code} já existe.`);

    return tx.equipmentBatch.create({
      data: {
        code: input.code.trim(),
        supplierId: input.supplierId,
        supplierInvoiceNumber: input.supplierInvoiceNumber?.trim() || null,
        productId: input.productEntries[0]?.productId || null,
        expectedQuantity: totalExpected,
        status: 'ABERTO',
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
    });
  });
}
