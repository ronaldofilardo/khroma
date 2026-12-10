import type { Prisma } from '@prisma/client';
import { emitComodatoChargeInTx } from '@/modules/billing/server/comodato-charge-service';

export async function emitSuporteComodatoIfApplicable(
  tx: Prisma.TransactionClient,
  input: {
    readonly requestId: string;
    readonly originRequestId?: string | null;
    readonly requesterOrgId: string;
    readonly toDistributor: boolean;
    readonly dispatchDocumentId: string | null;
    readonly productId?: string | null;
    readonly quantity: number;
    readonly actorId: string;
  },
): Promise<string | null> {
  if (!input.toDistributor && input.productId) {
    return emitComodatoChargeInTx(tx, {
      payerOrgId: input.requesterOrgId,
      equipmentRequestId: input.requestId,
      dispatchDocumentId: input.dispatchDocumentId,
      productId: input.productId,
      quantity: input.quantity,
      actorId: input.actorId,
    });
  }
  if (!input.toDistributor || !input.originRequestId) return null;

  const origin = await tx.equipmentRequest.findUnique({
    where: { id: input.originRequestId },
    select: { id: true, requesterOrgId: true, productId: true, quantity: true },
  });
  if (!origin) return null;

  return emitComodatoChargeInTx(tx, {
    payerOrgId: origin.requesterOrgId,
    managerId: input.requesterOrgId,
    equipmentRequestId: origin.id,
    dispatchDocumentId: input.dispatchDocumentId,
    productId: origin.productId,
    quantity: origin.quantity,
    actorId: input.actorId,
  });
}

export async function emitGestorComodatoIfApplicable(
  tx: Prisma.TransactionClient,
  input: {
    readonly integratorOrgId: string;
    readonly managerOrgId: string;
    readonly equipmentRequestId?: string | null;
    readonly dispatchDocumentId: string | null;
    readonly productId?: string | null;
    readonly quantity: number;
    readonly actorId: string;
  },
): Promise<string | null> {
  if (!input.productId) return null;
  return emitComodatoChargeInTx(tx, {
    payerOrgId: input.integratorOrgId,
    managerId: input.managerOrgId,
    equipmentRequestId: input.equipmentRequestId ?? null,
    dispatchDocumentId: input.dispatchDocumentId,
    productId: input.productId,
    quantity: input.quantity,
    actorId: input.actorId,
  });
}
