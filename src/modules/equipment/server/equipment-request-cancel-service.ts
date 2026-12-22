import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError } from '@/server/errors';
import { unlockCommercialTermsIfNoCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { recordEquipmentAudit } from './equipment-audit';
import { lockEquipmentRequest } from './equipment-request-lock';
import { notifyEquipmentRequestClosed } from './equipment-request-notifications';
import {
  releaseGestorReservedInventories,
  reopenOriginIfNoPendingSiblings,
} from './equipment-request-reopen-guard';
import { releaseDemandAllocationsForRequest } from './demand-allocation-release-service';

/** Cancela uma solicitação de remessa pendente aberta pelo próprio integrador. */
export async function cancelOwnEquipmentRequest(
  session: Session,
  input: { readonly requestId: string },
) {
  assertAuthorized(session, 'equipment:request');

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    await lockEquipmentRequest(tx, input.requestId);
    const request = await tx.equipmentRequest.findFirst({
      where: { id: input.requestId, requesterOrgId: session.organizationId, deletedAt: null },
      select: {
        id: true,
        requestCode: true,
        destination: true,
        targetOrgId: true,
        status: true,
        consumerAccountId: true,
        originRequestId: true,
        _count: { select: { fulfillments: true } },
      },
    });
    if (request === null) throw new NotFoundError('Solicitação não encontrada.');
    if (request.status !== 'PENDENTE') {
      throw new ConflictError('Apenas solicitações pendentes podem ser canceladas.');
    }
    if ((request._count?.fulfillments ?? 0) > 0) {
      throw new ConflictError('Não é possível cancelar uma solicitação que já possui equipamentos despachados.');
    }

    const now = new Date();
    const updated = await tx.equipmentRequest.updateMany({
      where: { id: request.id, status: 'PENDENTE' },
      data: { status: 'CANCELADO', resolvedAt: now, updatedBy: session.userId },
    });
    if (updated.count !== 1) {
      throw new ConflictError('Apenas solicitações pendentes podem ser canceladas.');
    }

    const reopenResult = await reopenOriginIfNoPendingSiblings(
      tx, request.originRequestId, request.requestCode, 'cancelada', session.userId,
    );
    await releaseGestorReservedInventories(tx, request.id, session.userId);

    if (request.consumerAccountId) {
      await unlockCommercialTermsIfNoCommitment(tx, session, request.consumerAccountId);
    }

    await recordEquipmentAudit(tx, session, {
      action: 'CANCEL_EQUIPMENT_REQUEST',
      entityType: 'EquipmentRequest',
      entityId: request.id,
      before: { status: 'PENDENTE' },
      after: { status: 'CANCELADO', originReopened: reopenResult.reopened },
    });
    await notifyEquipmentRequestClosed(tx, {
      requestId: request.id, requestCode: request.requestCode,
      destination: request.destination, targetOrgId: request.targetOrgId,
      requesterOrgId: session.organizationId, status: 'CANCELADO', actorId: session.userId,
    });

    return { id: request.id, status: 'CANCELADO' as const, resolvedAt: now, destination: request.destination };
  });
}

export async function cancelOwnEquipmentRequestWithRelease(
  session: Session,
  input: { readonly requestId: string },
) {
  const result = await cancelOwnEquipmentRequest(session, input);
  if (result.destination === 'SUPORTE_CENTRAL') {
    await releaseDemandAllocationsForRequest(result.id, session.userId);
  }
  return result;
}
