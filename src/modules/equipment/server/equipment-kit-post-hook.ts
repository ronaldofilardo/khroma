import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';
import { recordRequestFulfillments } from './equipment-movement-ledger';
import { emitGestorComodatoIfApplicable } from './equipment-comodato-dispatch';

export async function finalizeKitDispatchPostHook(
  tx: Prisma.TransactionClient,
  session: Session,
  input: {
    readonly parent: { readonly id: string; readonly serialNumber: string; readonly productId: string };
    readonly componentCount: number;
    readonly integratorOrgId: string;
    readonly dispatchDocumentId: string | null;
    readonly pendingRequest: {
      readonly id: string;
      readonly quantity: number;
      readonly remaining: number;
      readonly responseNotes?: string | null;
    } | null;
  },
) {
  if (input.pendingRequest) {
    await recordRequestFulfillments(tx, input.pendingRequest.id, [input.parent.id], session.userId);
    const outcome = calculateRequestFulfillment(
      input.pendingRequest.remaining,
      1,
      `${input.parent.serialNumber} (+${input.componentCount} câmeras)`,
      input.pendingRequest.responseNotes ?? null,
    );
    await tx.equipmentRequest.update({
      where: { id: input.pendingRequest.id },
      data: {
        status: outcome.nextStatus,
        responseNotes: outcome.note,
        resolvedAt: outcome.isPartial ? null : new Date(),
        updatedBy: session.userId,
      },
    });
  }
  await emitGestorComodatoIfApplicable(tx, {
    integratorOrgId: input.integratorOrgId,
    managerOrgId: session.organizationId,
    equipmentRequestId: input.pendingRequest?.id ?? null,
    dispatchDocumentId: input.dispatchDocumentId,
    productId: input.parent.productId,
    quantity: input.pendingRequest ? input.pendingRequest.quantity : 1,
    actorId: session.userId,
  });
}
