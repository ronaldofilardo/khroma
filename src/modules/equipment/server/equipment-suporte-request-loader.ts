import type { Prisma } from '@prisma/client';

export async function loadSuportePendingRequest(tx: Prisma.TransactionClient, requestId: string) {
  const request = await tx.equipmentRequest.findUnique({
    where: { id: requestId },
    select: {
      id: true, destination: true, status: true, productId: true, quantity: true,
      requesterOrgId: true, isCombo: true, originRequestId: true, responseNotes: true,
      requesterOrg: { select: { id: true, isDistributor: true, deletedAt: true } },
      _count: { select: { fulfillments: true } },
    },
  });
  if (!request) throw new Error('Solicitação de remessa não encontrada.');
  if (request.destination !== 'SUPORTE_CENTRAL') throw new Error('Solicitação não endereçada ao Suporte Central.');
  if (request.status !== 'PENDENTE') throw new Error('Apenas solicitações pendentes podem ser atendidas.');
  if (request.isCombo) throw new Error('Montagem de personalização não é suportada no estoque central.');
  if (!request.requesterOrg || request.requesterOrg.deletedAt) throw new Error('Organização solicitante inválida.');
  return request;
}

export async function reopenEscalatedOriginRequest(
  tx: Prisma.TransactionClient,
  originRequestId: string | null,
  actorId: string,
) {
  if (!originRequestId) return;
  await tx.equipmentRequest.updateMany({
    where: { id: originRequestId, status: 'ENCAMINHADO_SUPORTE' },
    data: {
      status: 'PENDENTE',
      resolvedAt: null,
      responseNotes: 'Remessa despachada pelo Suporte Central ao Gestor — pronta para atendimento após recebimento.',
      updatedBy: actorId,
    },
  });
}
