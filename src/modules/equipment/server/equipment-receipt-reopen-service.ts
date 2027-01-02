import type { Prisma } from '@prisma/client';
import {
  collectKitReceivedSerials,
  hasPendingKitEscalation,
  type EscalatedKitStatusRow,
} from '../domain/kit-reopen-serials-rules';
import { reserveInventoriesForOriginRequest } from './equipment-receipt-reserve-query';
import { lockEquipmentRequest } from './equipment-request-lock';

export type ReopenedRequestSummary = {
  readonly id: string;
  readonly requestCode: string;
  readonly integratorName: string;
  readonly productName: string;
  readonly receivedSerials: readonly string[];
};

type SuporteOriginRow = {
  readonly id: string;
  readonly requestCode: string;
  readonly originRequest: {
    readonly id: string;
    readonly requestCode: string;
    readonly status: string;
    readonly isKit?: boolean;
    readonly requesterOrg: { readonly name: string } | null;
    readonly product: { readonly name: string };
    readonly escalatedRequests?: readonly EscalatedKitStatusRow[];
  } | null;
};

type OriginMeta = { requestCode: string; integratorName: string; productName: string; suporteCode: string };

function collectReopenCandidates(
  suporteRequests: readonly SuporteOriginRow[],
  serialsBySuporteRequestId: ReadonlyMap<string, readonly string[]>,
) {
  const serialsByOrigin = new Map<string, string[]>();
  const originMeta = new Map<string, OriginMeta>();
  for (const sup of suporteRequests) {
    const origin = sup.originRequest;
    const isReopenable = origin && (origin.status === 'ENCAMINHADO_SUPORTE' || origin.status === 'PENDENTE');
    if (!isReopenable || (origin.isKit && hasPendingKitEscalation(origin.escalatedRequests))) continue;
    const list = serialsByOrigin.get(origin.id) ?? [];
    list.push(...(serialsBySuporteRequestId.get(sup.id) ?? []));
    if (origin.isKit) list.push(...collectKitReceivedSerials(origin.escalatedRequests));
    serialsByOrigin.set(origin.id, list);
    originMeta.set(origin.id, {
      requestCode: origin.requestCode,
      integratorName: origin.requesterOrg?.name ?? 'Integrador',
      productName: origin.product.name,
      suporteCode: sup.requestCode,
    });
  }
  return { serialsByOrigin, originMeta };
}

export async function reopenEscalatedOriginsOnReceipt(
  tx: Prisma.TransactionClient,
  serialsBySuporteRequestId: ReadonlyMap<string, readonly string[]>,
  actorId: string,
  inventoryIdsBySuporteRequestId?: ReadonlyMap<string, readonly string[]>,
): Promise<readonly ReopenedRequestSummary[]> {
  const suporteRequestIds = [...serialsBySuporteRequestId.keys()];
  if (suporteRequestIds.length === 0 || typeof tx.equipmentRequest?.findMany !== 'function') return [];

  const suporteRequests = await tx.equipmentRequest.findMany({
    where: { id: { in: suporteRequestIds }, originRequestId: { not: null } },
    select: {
      id: true, requestCode: true,
      originRequest: {
        select: {
          id: true, requestCode: true, status: true, isKit: true,
          requesterOrg: { select: { name: true } }, product: { select: { name: true } },
          escalatedRequests: {
            where: { deletedAt: null },
            select: { id: true, status: true, fulfillments: { select: { inventory: { select: { serialNumber: true, status: true } } } } },
          },
        },
      },
    },
  });

  if (inventoryIdsBySuporteRequestId) {
    for (const sup of suporteRequests) {
      if (!sup.originRequest) continue;
      const ids = inventoryIdsBySuporteRequestId.get(sup.id) ?? [];
      await reserveInventoriesForOriginRequest(tx, sup.originRequest.id, ids, actorId);
    }
  }

  const { serialsByOrigin, originMeta } = collectReopenCandidates(suporteRequests, serialsBySuporteRequestId);
  const originIds = [...new Set(suporteRequests.map((sup) => sup.originRequest?.id).filter((id): id is string => Boolean(id)))].sort();
  for (const originId of originIds) await lockEquipmentRequest(tx, originId);
  const summaries: ReopenedRequestSummary[] = [];
  for (const [originId, serials] of serialsByOrigin.entries()) {
    const meta = originMeta.get(originId);
    if (!meta) continue;
    await tx.equipmentRequest.updateMany({
      where: { id: originId, status: 'ENCAMINHADO_SUPORTE' },
      data: { status: 'PENDENTE', resolvedAt: null, responseNotes: `Recebido pelo Gestor (${meta.suporteCode}) — pronto para despacho ao Integrador.`, updatedBy: actorId },
    });
    summaries.push({ id: originId, requestCode: meta.requestCode, integratorName: meta.integratorName, productName: meta.productName, receivedSerials: [...new Set(serials)] });
  }
  return summaries;
}
