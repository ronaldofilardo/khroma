import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { canResolveEquipmentRequest } from '../domain/request-rules';
import { recordEquipmentAudit } from './equipment-audit';
import { lockEquipmentRequest } from './equipment-request-lock';
import { notifyEquipmentRequestClosed } from './equipment-request-notifications';
import {
  releaseGestorReservedInventories,
  reopenOriginIfNoPendingSiblings,
} from './equipment-request-reopen-guard';
import { releaseDemandAllocationsForRequestInTx } from './demand-allocation-release-service';

export async function updateEquipmentRequestStatus(
  session: Session,
  input: {
    readonly requestId: string;
    readonly status: 'RECUSADO' | 'CANCELADO';
    readonly responseNotes?: string;
    readonly releaseAllocations?: boolean;
  },
) {
  assertAuthorized(session, 'equipment:request:manage');

  if (input.status !== 'RECUSADO' && input.status !== 'CANCELADO') {
    throw new ValidationError('Atendimento só pode ser concluído via despacho físico de equipamentos.');
  }

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    await lockEquipmentRequest(tx, input.requestId);
    const existing = await tx.equipmentRequest.findUnique({
      where: { id: input.requestId },
      select: {
        id: true, requestCode: true, destination: true, targetOrgId: true, requesterOrgId: true,
        status: true, originRequestId: true, deletedAt: true,
        _count: { select: { fulfillments: true } },
      },
    });
    if (!existing || existing.deletedAt) throw new NotFoundError('Solicitação de equipamento não encontrada.');

    if (!canResolveEquipmentRequest(existing, session, input.status)) {
      throw new ForbiddenError('Você não tem permissão para alterar o status desta solicitação.');
    }
    if ((existing._count?.fulfillments ?? 0) > 0) {
      throw new ConflictError('Não é possível recusar ou cancelar uma solicitação com equipamentos já despachados.');
    }

    const resolvedAt = new Date();
    const responseNotes = input.responseNotes?.trim() || null;
    const locked = await tx.equipmentRequest.updateMany({
      where: { id: input.requestId, status: 'PENDENTE' },
      data: {
        status: input.status,
        responseNotes,
        resolvedAt,
        updatedBy: session.userId,
      },
    });
    if (locked.count !== 1) {
      throw new ConflictError('Esta solicitação já foi resolvida ou encaminhada.');
    }

    const reopenResult = await reopenOriginIfNoPendingSiblings(
      tx,
      existing.originRequestId,
      existing.requestCode,
      input.status === 'RECUSADO' ? 'recusada' : 'cancelada',
      session.userId,
    );
    await releaseGestorReservedInventories(tx, existing.id, session.userId);
    if (input.releaseAllocations && existing.destination === 'SUPORTE_CENTRAL') {
      await releaseDemandAllocationsForRequestInTx(tx, existing.id, session.userId);
    }

    await recordEquipmentAudit(tx, session, {
      action: 'UPDATE_EQUIPMENT_REQUEST_STATUS',
      entityType: 'EquipmentRequest',
      entityId: existing.id,
      before: { status: existing.status },
      after: { status: input.status, originReopened: reopenResult.reopened },
    });
    await notifyEquipmentRequestClosed(tx, {
      requestId: existing.id, requestCode: existing.requestCode,
      destination: existing.destination, targetOrgId: existing.targetOrgId,
      requesterOrgId: existing.requesterOrgId, status: input.status,
      actorId: session.userId, notifyRequester: existing.requesterOrgId !== session.organizationId,
    });

    return { id: existing.id, status: input.status, responseNotes, resolvedAt, destination: existing.destination };
  });
}

export async function updateEquipmentRequestStatusWithRelease(
  session: Session,
  input: {
    readonly requestId: string;
    readonly status: 'RECUSADO' | 'CANCELADO';
    readonly responseNotes?: string;
  },
) {
  return updateEquipmentRequestStatus(session, { ...input, releaseAllocations: true });
}
