import type { Prisma } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';
import { recordRequestFulfillments } from './equipment-movement-ledger';
import { lockEquipmentRequest } from './equipment-request-lock';

type GestorPendingRequest = {
  readonly id: string;
  readonly productId: string;
  readonly quantity: number;
  readonly responseNotes: string | null;
  readonly remaining: number;
};

async function loadAndValidatePendingRequest(
  tx: Prisma.TransactionClient,
  session: Session,
  integratorOrgId: string,
  requestId: string,
  serialCount: number,
): Promise<GestorPendingRequest> {
  await lockEquipmentRequest(tx, requestId);
  const request = await tx.equipmentRequest.findUnique({
    where: { id: requestId },
    select: {
      id: true, destination: true, targetOrgId: true, requesterOrgId: true,
      productId: true, quantity: true, isKit: true, status: true, responseNotes: true, deletedAt: true,
      _count: { select: { fulfillments: true } },
    },
  });
  if (!request || request.deletedAt) throw new NotFoundError('Solicitação de remessa não encontrada.');
  if (request.status !== 'PENDENTE') throw new ConflictError('Apenas solicitações pendentes podem ser atendidas.');
  if (request.isKit) throw new ValidationError('Solicitações de kit devem ser atendidas via montagem de kit.');
  if (request.destination !== 'GESTOR_DISTRIBUIDOR' || request.targetOrgId !== session.organizationId) {
    throw new ForbiddenError('Solicitação não pertence à carteira deste gestor.');
  }
  if (request.requesterOrgId !== integratorOrgId) {
    throw new ValidationError('O integrador selecionado não é o solicitante deste pedido.');
  }
  const remaining = request.quantity - request._count.fulfillments;
  if (remaining <= 0) throw new ConflictError('Esta solicitação já foi integralmente atendida.');
  if (serialCount > remaining) {
    throw new ValidationError(`Selecione no máximo ${remaining} equipamento(s) para o saldo pendente.`);
  }
  return {
    id: request.id, productId: request.productId, quantity: request.quantity,
    responseNotes: request.responseNotes, remaining,
  };
}

export async function validateAndLoadGestorDispatch(
  tx: Prisma.TransactionClient,
  session: Session,
  input: {
    readonly serialNumbers: readonly string[];
    readonly integratorOrgId: string;
    readonly requestId?: string;
  },
) {
  const uniqueSerials = [...new Set(input.serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
  if (uniqueSerials.length === 0) throw new ValidationError('Nenhum número de série informado.');

  const pendingRequest = input.requestId
    ? await loadAndValidatePendingRequest(tx, session, input.integratorOrgId, input.requestId, uniqueSerials.length)
    : null;

  const matched = await tx.equipmentInventory.findMany({
    where: {
      serialNumber: { in: uniqueSerials }, distributorOrgId: session.organizationId,
      status: 'ESTOQUE_GESTOR', parentInventoryId: null,
      ...(pendingRequest ? { productId: pendingRequest.productId } : {}),
    },
    select: { id: true, serialNumber: true, productId: true, reservedForRequestId: true },
  });
  if (matched.length !== uniqueSerials.length) {
    throw new ConflictError('Um ou mais seriais não estão disponíveis em ESTOQUE_GESTOR para o produto solicitado.');
  }
  const blocked = matched.find((rec) => rec.reservedForRequestId && rec.reservedForRequestId !== pendingRequest?.id);
  if (blocked) throw new ConflictError(`O serial ${blocked.serialNumber} está reservado para outro pedido escalado.`);
  return { uniqueSerials, matchedIds: matched.map((rec) => rec.id), matchedProductId: matched[0]?.productId ?? null, pendingRequest };
}

export async function finalizeGestorRequestFulfillment(
  tx: Prisma.TransactionClient,
  session: Session,
  request: GestorPendingRequest,
  matchedIds: readonly string[],
  uniqueSerials: readonly string[],
) {
  await recordRequestFulfillments(tx, request.id, matchedIds, session.userId);
  const outcome = calculateRequestFulfillment(
    request.remaining, matchedIds.length, uniqueSerials.join(', '), request.responseNotes,
  );
  await tx.equipmentRequest.update({
    where: { id: request.id },
    data: { status: outcome.nextStatus, responseNotes: outcome.note, resolvedAt: outcome.isPartial ? null : new Date(), updatedBy: session.userId },
  });
}
