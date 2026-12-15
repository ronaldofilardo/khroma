import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';
import { recordRequestFulfillments } from './equipment-movement-ledger';

export async function finalizeKitDispatchPostHook(
  tx: Prisma.TransactionClient,
  session: Session,
  input: {
    readonly parent: { readonly id: string; readonly serialNumber: string; readonly productId: string };
    readonly componentCount: number;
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
}
