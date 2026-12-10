import type { EquipmentDispatchType, Prisma } from '@prisma/client';
import { validateTransportInvoiceNumber } from '../domain/dispatch-document-rules';

type DispatchDocumentTx = {
  readonly equipmentDispatchDocument?: Prisma.TransactionClient['equipmentDispatchDocument'];
};

export type ResolveDispatchDocumentInput = {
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
  if (!check.valid) throw new Error(check.error);
  if (!check.normalized) return null;

  const docRepo = tx.equipmentDispatchDocument;
  if (!docRepo || typeof docRepo.create !== 'function') return null;

  const recentThreshold = new Date(Date.now() - 10 * 60 * 1000);
  if (typeof docRepo.findFirst === 'function') {
    const existing = await docRepo.findFirst({
      where: {
        documentNumber: check.normalized,
        issuerOrgId: input.issuerOrgId,
        recipientOrgId: input.recipientOrgId,
        dispatchType: input.dispatchType,
        issuedAt: { gte: recentThreshold },
      },
      orderBy: { issuedAt: 'desc' },
      select: { id: true },
    });
    if (existing) return existing.id;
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
