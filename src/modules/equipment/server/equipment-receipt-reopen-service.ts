import type { Prisma } from '@prisma/client';

export type ReopenedRequestSummary = {
  readonly id: string;
  readonly requestCode: string;
  readonly integratorName: string;
  readonly productName: string;
  readonly receivedSerials: readonly string[];
};

export async function reopenEscalatedOriginsOnReceipt(
  tx: Prisma.TransactionClient,
  serialsBySuporteRequestId: ReadonlyMap<string, readonly string[]>,
  actorId: string,
): Promise<readonly ReopenedRequestSummary[]> {
  const suporteRequestIds = [...serialsBySuporteRequestId.keys()];
  if (suporteRequestIds.length === 0 || typeof tx.equipmentRequest?.findMany !== 'function') return [];

  const suporteRequests = await tx.equipmentRequest.findMany({
    where: { id: { in: suporteRequestIds }, originRequestId: { not: null } },
    select: {
      id: true,
      requestCode: true,
      originRequest: {
        select: {
          id: true,
          requestCode: true,
          status: true,
          requesterOrg: { select: { name: true } },
          product: { select: { name: true } },
        },
      },
    },
  });

  const serialsByOrigin = new Map<string, string[]>();
  const originMeta = new Map<string, { requestCode: string; integratorName: string; productName: string; suporteCode: string }>();
  for (const sup of suporteRequests) {
    const origin = sup.originRequest;
    if (!origin || (origin.status !== 'ENCAMINHADO_SUPORTE' && origin.status !== 'PENDENTE')) continue;
    const list = serialsByOrigin.get(origin.id) ?? [];
    list.push(...(serialsBySuporteRequestId.get(sup.id) ?? []));
    serialsByOrigin.set(origin.id, list);
    originMeta.set(origin.id, {
      requestCode: origin.requestCode,
      integratorName: origin.requesterOrg?.name ?? 'Integrador',
      productName: origin.product.name,
      suporteCode: sup.requestCode,
    });
  }

  const summaries: ReopenedRequestSummary[] = [];
  for (const [originId, serials] of serialsByOrigin.entries()) {
    const meta = originMeta.get(originId);
    if (!meta) continue;
    await tx.equipmentRequest.updateMany({
      where: { id: originId, status: 'ENCAMINHADO_SUPORTE' },
      data: {
        status: 'PENDENTE',
        resolvedAt: null,
        responseNotes: `Recebido pelo Gestor (${meta.suporteCode}) — pronto para despacho ao Integrador.`,
        updatedBy: actorId,
      },
    });
    summaries.push({
      id: originId,
      requestCode: meta.requestCode,
      integratorName: meta.integratorName,
      productName: meta.productName,
      receivedSerials: [...new Set(serials)],
    });
  }
  return summaries;
}
