import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';
import { recordRequestFulfillments } from './equipment-movement-ledger';
import { lockEquipmentRequest } from './equipment-request-lock';
import { activateComodatoLinksOnDispatch } from '@/modules/billing/server/comodato-inventory-sync';

type GestorPendingRequest = {
  readonly id: string;
  readonly productId: string;
  readonly quantity: number;
  readonly responseNotes: string | null;
  readonly remaining: number;
};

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
  if (uniqueSerials.length === 0) throw new Error('Nenhum número de série informado.');

  let pendingRequest: GestorPendingRequest | null = null;
  if (input.requestId) {
    await lockEquipmentRequest(tx, input.requestId);
    const request = await tx.equipmentRequest.findUnique({
      where: { id: input.requestId },
      select: {
        id: true, destination: true, targetOrgId: true, requesterOrgId: true,
        productId: true, quantity: true, isKit: true, status: true, responseNotes: true,
        _count: { select: { fulfillments: true } },
      },
    });
    if (!request) throw new Error('Solicitação de remessa não encontrada.');
    if (request.status !== 'PENDENTE') throw new Error('Apenas solicitações pendentes podem ser atendidas.');
    if (request.isKit) throw new Error('Solicitações de kit devem ser atendidas via montagem de kit.');
    if (request.destination !== 'GESTOR_DISTRIBUIDOR' || request.targetOrgId !== session.organizationId) {
      throw new Error('Solicitação não pertence à carteira deste gestor.');
    }
    if (request.requesterOrgId !== input.integratorOrgId) {
      throw new Error('O integrador selecionado não é o solicitante deste pedido.');
    }
    const remaining = request.quantity - request._count.fulfillments;
    if (remaining <= 0) throw new Error('Esta solicitação já foi integralmente atendida.');
    if (uniqueSerials.length > remaining) {
      throw new Error(`Selecione no máximo ${remaining} equipamento(s) para o saldo pendente.`);
    }
    pendingRequest = {
      id: request.id, productId: request.productId, quantity: request.quantity,
      responseNotes: request.responseNotes, remaining,
    };
  }

  const matched = await tx.equipmentInventory.findMany({
    where: {
      serialNumber: { in: uniqueSerials },
      distributorOrgId: session.organizationId,
      status: 'ESTOQUE_GESTOR',
      parentInventoryId: null,
      ...(pendingRequest ? { productId: pendingRequest.productId } : {}),
    },
    select: { id: true, serialNumber: true, productId: true },
  });
  if (matched.length !== uniqueSerials.length) {
    throw new Error('Um ou mais seriais não estão disponíveis em ESTOQUE_GESTOR para o produto solicitado.');
  }

  return {
    uniqueSerials,
    matchedIds: matched.map((record) => record.id),
    matchedProductId: matched[0]?.productId ?? null,
    pendingRequest,
  };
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
  await activateComodatoLinksOnDispatch(tx, { requestId: request.id, inventoryIds: matchedIds });
}
