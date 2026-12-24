import { ConflictError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';
import { recordSuporteDispatchLedger } from './equipment-dispatch-post-hook';
import {
  annotateEscalatedOriginDispatched,
  loadSuportePendingRequest,
} from './equipment-suporte-request-loader';
import { lockEquipmentRequest } from './equipment-request-lock';
import { recordEquipmentAudit } from './equipment-audit';
import { notifyEquipmentDispatched } from './equipment-custody-notifications';
import {
  assertInventoriesNotReservedForOtherRequest,
  markDemandAllocationsDispatched,
} from './demand-allocation-dispatch';

function normalizeUniqueSerials(serialNumbers: readonly string[]): string[] {
  const unique = [...new Set(serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
  if (unique.length === 0) throw new ValidationError('Selecione ao menos um número de série para despachar.');
  return unique;
}

export async function fulfillSuporteEquipmentRequest(
  session: Session,
  input: {
    readonly requestId: string;
    readonly serialNumbers: readonly string[];
    readonly transportInvoiceNumber?: string | null;
  },
) {
  assertAuthorized(session, 'equipment:dispatch');
  assertAuthorized(session, 'equipment:stock-read');
  const uniqueSerials = normalizeUniqueSerials(input.serialNumbers);

  return executeTenantTransaction(session, 'equipment:dispatch', async (tx) => {
    await lockEquipmentRequest(tx, input.requestId);
    const request = await loadSuportePendingRequest(tx, input.requestId);
    const remaining = request.quantity - request._count.fulfillments;
    if (remaining <= 0) throw new ConflictError('Esta solicitação já foi integralmente atendida.');
    if (uniqueSerials.length > remaining) {
      throw new ValidationError(`Selecione no máximo ${remaining} equipamento(s) para o saldo pendente.`);
    }

    const matched = await tx.equipmentInventory.findMany({
      where: {
        serialNumber: { in: uniqueSerials },
        status: 'EM_ESTOQUE',
        productId: request.productId,
        parentInventoryId: null,
      },
      select: { id: true, serialNumber: true },
    });
    if (matched.length !== uniqueSerials.length) {
      throw new ConflictError('Um ou mais seriais não estão disponíveis em EM_ESTOQUE para o produto solicitado.');
    }

    const matchedIds = matched.map((record) => record.id);
    await assertInventoriesNotReservedForOtherRequest(tx, matchedIds, request.id);
    const toDistributor = request.requesterOrg.isDistributor;
    const toStatus = toDistributor ? ('EM_TRANSITO_GESTOR' as const) : ('EM_TRANSITO_INTEGRADOR' as const);
    const updateData = toDistributor
      ? { distributorOrgId: request.requesterOrgId, status: toStatus, updatedBy: session.userId }
      : { assignedOrgId: request.requesterOrgId, status: toStatus, updatedBy: session.userId };

    const updated = await tx.equipmentInventory.updateMany({
      where: { id: { in: matchedIds }, status: 'EM_ESTOQUE' },
      data: updateData,
    });
    if (updated.count !== matchedIds.length) {
      throw new ConflictError('Conflito de concorrência: parte dos seriais já foi movimentada.');
    }

    await recordSuporteDispatchLedger(tx, {
      requestId: request.id,
      originRequestId: request.originRequestId,
      productId: request.productId,
      quantity: request.quantity,
      matchedIds,
      issuerOrgId: session.organizationId,
      recipientOrgId: request.requesterOrgId,
      toStatus,
      actorId: session.userId,
      toDistributor,
      transportInvoiceNumber: input.transportInvoiceNumber,
    });

    const outcome = calculateRequestFulfillment(remaining, matchedIds.length, uniqueSerials.join(', '), request.responseNotes);
    await tx.equipmentRequest.update({
      where: { id: request.id },
      data: {
        status: outcome.nextStatus,
        responseNotes: outcome.note,
        resolvedAt: outcome.isPartial ? null : new Date(),
        updatedBy: session.userId,
      },
    });

    await markDemandAllocationsDispatched(tx, request.id, matchedIds, session.userId);
    await annotateEscalatedOriginDispatched(tx, request.originRequestId, session.userId, matchedIds.length, request.requestCode);
    await recordEquipmentAudit(tx, session, { action: 'DISPATCH_SUPORTE_EQUIPMENT', entityType: 'EquipmentRequest', entityId: request.id, after: { count: matchedIds.length, toStatus, isPartial: outcome.isPartial } });
    await notifyEquipmentDispatched(tx, { targetOrgId: request.requesterOrgId, toDistributor, count: matchedIds.length, requestId: request.id, requestCode: request.requestCode, isPartial: outcome.isPartial, resolvedTargetOrgId: null, actorId: session.userId });

    return { count: matchedIds.length, isPartial: outcome.isPartial, remainingQuantity: outcome.remainingQuantity, toStatus };
  });
}
