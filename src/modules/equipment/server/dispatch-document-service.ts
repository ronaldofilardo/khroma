import { ConflictError, ValidationError } from '@/server/errors';
import type { EquipmentDispatchType, Prisma } from '@prisma/client';
import { validateTransportInvoiceNumber } from '../domain/dispatch-document-rules';

type DispatchDocumentTx = {
  readonly equipmentDispatchDocument?: Prisma.TransactionClient['equipmentDispatchDocument'];
};

type ResolveDispatchDocumentInput = {
  readonly documentNumber?: string | null;
  readonly issuerOrgId: string;
  readonly recipientOrgId: string;
  readonly dispatchType: EquipmentDispatchType;
  readonly actorId: string;
  readonly notes?: string | null;
};

export async function resolveOrCreateDispatchDocumentId(
  tx: DispatchDocumentTx,
  input: ResolveDispatchDocumentInput,
): Promise<string | null> {
  const check = validateTransportInvoiceNumber(input.documentNumber, false);
  if (!check.valid) throw new ValidationError(check.error ?? 'NF de remessa inválida.');
  if (!check.normalized) return null;

  const docRepo = tx.equipmentDispatchDocument;
  if (!docRepo || typeof docRepo.create !== 'function') return null;

  if (typeof docRepo.findFirst === 'function') {
    const existing = await docRepo.findFirst({
      where: {
        issuerOrgId: input.issuerOrgId,
        documentNumber: check.normalized,
      },
      select: { id: true, recipientOrgId: true },
    });
    if (existing) {
      if (existing.recipientOrgId && existing.recipientOrgId !== input.recipientOrgId) {
        throw new ConflictError('Esta NF de remessa já está vinculada a outro destinatário.');
      }
      return existing.id;
    }
  }

  const created = await docRepo.create({
    data: {
      documentNumber: check.normalized,
      issuerOrgId: input.issuerOrgId,
      recipientOrgId: input.recipientOrgId,
      dispatchType: input.dispatchType,
      notes: input.notes?.trim() || null,
      createdBy: input.actorId,
      updatedBy: input.actorId,
    },
    select: { id: true },
  });
  return created.id;
}
