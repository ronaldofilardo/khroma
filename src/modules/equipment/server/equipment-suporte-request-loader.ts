import type { Prisma } from '@prisma/client';

export async function loadSuportePendingRequest(tx: Prisma.TransactionClient, requestId: string) {
  const request = await tx.equipmentRequest.findUnique({
    where: { id: requestId },
    select: {
      id: true, requestCode: true, destination: true, status: true, productId: true, quantity: true,
      requesterOrgId: true, isKit: true, originRequestId: true, responseNotes: true, deletedAt: true,
      requesterOrg: { select: { id: true, isDistributor: true, deletedAt: true } },
      _count: { select: { fulfillments: true } },
    },
  });
  if (!request || request.deletedAt) throw new Error('Solicitação de remessa não encontrada.');
  if (request.destination !== 'SUPORTE_CENTRAL') throw new Error('Solicitação não endereçada ao Suporte Central.');
  if (request.status !== 'PENDENTE') throw new Error('Apenas solicitações pendentes podem ser atendidas.');
  if (request.isKit) throw new Error('Montagem de kit não é suportada no estoque central.');
  if (!request.requesterOrg || request.requesterOrg.deletedAt) throw new Error('Organização solicitante inválida.');
  return request;
}

export async function annotateEscalatedOriginDispatched(
  tx: Prisma.TransactionClient,
  originRequestId: string | null,
  actorId: string,
  dispatchedCount: number,
  suporteRequestCode?: string,
) {
  if (!originRequestId) return;
  const codePart = suporteRequestCode ? ` (${suporteRequestCode})` : '';
  await tx.equipmentRequest.updateMany({
    where: { id: originRequestId, status: 'ENCAMINHADO_SUPORTE' },
    data: {
      responseNotes: `Suporte despachou ${dispatchedCount} un.${codePart} ao Gestor — aguardando recebimento físico.`,
      updatedBy: actorId,
    },
  });
}
