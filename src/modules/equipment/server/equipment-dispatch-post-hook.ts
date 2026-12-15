import type { Prisma } from '@prisma/client';
import type { EquipmentStatus } from '../domain/equipment-status';
import { resolveOrCreateDispatchDocumentId } from './dispatch-document-service';
import { recordEquipmentMovements, recordRequestFulfillments } from './equipment-movement-ledger';
import { emitSuporteComodatoIfApplicable } from './equipment-comodato-dispatch';
import { activateComodatoLinksOnDispatch } from '@/modules/billing/server/comodato-inventory-sync';

export async function recordSuporteDispatchLedger(
  tx: Prisma.TransactionClient,
  input: {
    readonly requestId: string;
    readonly originRequestId?: string | null;
    readonly productId?: string;
    readonly quantity?: number;
    readonly matchedIds: readonly string[];
    readonly issuerOrgId: string;
    readonly recipientOrgId: string;
    readonly toStatus: EquipmentStatus;
    readonly actorId: string;
    readonly toDistributor: boolean;
    readonly transportInvoiceNumber?: string | null;
  },
) {
  const dispatchDocumentId = await resolveOrCreateDispatchDocumentId(tx, {
    documentNumber: input.transportInvoiceNumber,
    issuerOrgId: input.issuerOrgId,
    recipientOrgId: input.recipientOrgId,
    dispatchType: 'COM_PEDIDO',
    actorId: input.actorId,
  });

  await recordRequestFulfillments(tx, input.requestId, input.matchedIds, input.actorId);
  await recordEquipmentMovements(
    tx,
    input.matchedIds.map((inventoryId) => ({
      inventoryId,
      fromStatus: 'EM_ESTOQUE',
      toStatus: input.toStatus,
      fromOrgId: input.issuerOrgId,
      toOrgId: input.recipientOrgId,
      requestId: input.requestId,
      dispatchDocumentId,
      actorId: input.actorId,
      reason: input.toDistributor
        ? 'Despacho do Suporte Central para Gestor'
        : 'Despacho direto Suporte Central para Integrador',
    })),
  );

  await emitSuporteComodatoIfApplicable(tx, {
    requestId: input.requestId,
    originRequestId: input.originRequestId,
    requesterOrgId: input.recipientOrgId,
    toDistributor: input.toDistributor,
    dispatchDocumentId,
    productId: input.productId,
    quantity: input.quantity ?? input.matchedIds.length,
    actorId: input.actorId,
  });
  await activateComodatoLinksOnDispatch(tx, {
    requestId: input.requestId,
    originRequestId: input.originRequestId,
    inventoryIds: input.matchedIds,
  });
  return dispatchDocumentId;
}
