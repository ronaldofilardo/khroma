import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { recordEquipmentAudit } from './equipment-audit';
import { batchEscalateSchema } from './equipment-escalation-schemas';
import { lockEquipmentRequest } from './equipment-request-lock';
import { notifyEquipmentRequestEscalated } from './equipment-request-notifications';
import {
  assertGestorDistributorForEscalation,
  validateEscalationOrigin,
} from './equipment-request-escalation-guards';

/** Encaminha em lote atômico as solicitações faltantes do Gestor ao Suporte Central. */
export async function escalateMissingRequestsToSuporte(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'equipment:request:manage');
  if (session.role !== 'GESTOR') {
    throw new ForbiddenError('Apenas o Gestor Distribuidor pode encaminhar faltantes ao Suporte Central.');
  }
  const parsed = batchEscalateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? 'Dados inválidos para encaminhamento.');
  }
  const sortedEntries = [...parsed.data.entries].sort((first, second) =>
    first.originRequestId.localeCompare(second.originRequestId),
  );
  const originIds = sortedEntries.map((entry) => entry.originRequestId);

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const gestorName = await assertGestorDistributorForEscalation(tx, session);
    for (const entry of sortedEntries) {
      await lockEquipmentRequest(tx, entry.originRequestId);
    }
    const origins = await tx.equipmentRequest.findMany({
      where: { id: { in: originIds } },
      select: {
        id: true, requestCode: true, destination: true, targetOrgId: true, requesterOrgId: true,
        productId: true, quantity: true, isKit: true, status: true,
        requesterOrg: { select: { name: true } },
        product: { select: { code: true, name: true } },
        escalatedRequests: {
          where: { status: 'PENDENTE', deletedAt: null },
          select: { id: true, status: true, quantity: true, _count: { select: { fulfillments: true } } },
        },
        _count: { select: { fulfillments: true } },
      },
    });
    const byId = new Map(origins.map((origin) => [origin.id, origin]));
    let totalUnits = 0;

    for (const entry of sortedEntries) {
      const origin = byId.get(entry.originRequestId);
      const valid = validateEscalationOrigin(origin, session, entry.quantity);
      const locked = await tx.equipmentRequest.updateMany({
        where: { id: valid.id, status: 'PENDENTE' },
        data: { status: 'ENCAMINHADO_SUPORTE', resolvedAt: null, responseNotes: 'Encaminhado ao Suporte Central Khroma', updatedBy: session.userId },
      });
      if (locked.count !== 1) {
        throw new ConflictError('Conflito de concorrência: uma solicitação já foi encaminhada ou resolvida.');
      }
      const created = await tx.equipmentRequest.create({
        data: {
          requesterOrgId: session.organizationId, destination: 'SUPORTE_CENTRAL', targetOrgId: null,
          productId: valid.productId, quantity: entry.quantity, originRequestId: valid.id,
          notes: entry.notes?.trim() || `Reposição para atender solicitação de ${valid.requesterOrg?.name ?? 'Integrador'}`,
          createdBy: session.userId,
        },
        select: { id: true, requestCode: true },
      });
      await recordEquipmentAudit(tx, session, {
        action: 'ESCALATE_EQUIPMENT_REQUEST_BATCH', entityType: 'EquipmentRequest', entityId: created.id,
        before: { originRequestId: valid.id, status: 'PENDENTE' }, after: { escalatedId: created.id, quantity: entry.quantity },
      });
      const productLabel = origin?.product ? `${origin.product.code} — ${origin.product.name}` : undefined;
      await notifyEquipmentRequestEscalated(tx, {
        escalatedId: created.id, originRequestId: valid.id, requesterOrgId: valid.requesterOrgId,
        gestorOrgId: session.organizationId, quantity: entry.quantity, actorId: session.userId,
        escalatedCode: created.requestCode, originRequestCode: valid.requestCode,
        gestorName, requesterName: valid.requesterOrg?.name, productLabel,
      });
      totalUnits += entry.quantity;
    }

    return { escalatedCount: sortedEntries.length, totalUnits };
  });
}
