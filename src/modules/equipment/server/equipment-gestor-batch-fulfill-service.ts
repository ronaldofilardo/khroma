import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertCanDispatchToIntegrator } from '../domain/custody-rules';
import { resolveOrCreateDispatchDocumentId } from './dispatch-document-service';
import {
  finalizeGestorRequestFulfillment,
  validateAndLoadGestorDispatch,
} from './equipment-gestor-request-fulfill';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { recordEquipmentAudit } from './equipment-audit';
import { notifyEquipmentDispatched } from './equipment-custody-notifications';

export type KitGroupDispatchEntry = {
  readonly requestId: string;
  readonly serialNumbers: readonly string[];
};

function assertNoDuplicateSerialsAcrossEntries(entries: readonly KitGroupDispatchEntry[]): void {
  const seen = new Set<string>();
  for (const entry of entries) {
    for (const raw of entry.serialNumbers) {
      const serial = raw.trim();
      if (!serial) continue;
      if (seen.has(serial)) {
        throw new ValidationError(`O serial ${serial} foi selecionado em mais de um pedido do kit.`);
      }
      seen.add(serial);
    }
  }
  if (seen.size === 0) throw new ValidationError('Selecione ao menos um número de série para despachar.');
}

/** Atende múltiplos pedidos pendentes de um kit do mesmo integrador com uma única NF de remessa. */
export async function dispatchKitGroupFromGestor(
  session: Session,
  input: {
    readonly integratorOrgId: string;
    readonly entries: readonly KitGroupDispatchEntry[];
    readonly transportInvoiceNumber?: string | null;
  },
) {
  assertAuthorized(session, 'equipment:dispatch');
  const activeEntries = input.entries.filter((entry) => entry.serialNumbers.length > 0);
  if (activeEntries.length === 0) throw new ValidationError('Nenhum pedido com seriais selecionados.');
  assertNoDuplicateSerialsAcrossEntries(activeEntries);

  return executeTenantTransaction(session, 'equipment:dispatch', async (tx) => {
    const integrator = await tx.organization.findUnique({
      where: { id: input.integratorOrgId },
      select: { id: true, isDistributor: true, managerId: true },
    });
    if (!integrator) throw new NotFoundError('Integrador de destino não encontrado.');
    assertCanDispatchToIntegrator(integrator, session.organizationId);

    const dispatchDocumentId = await resolveOrCreateDispatchDocumentId(tx, {
      documentNumber: input.transportInvoiceNumber,
      issuerOrgId: session.organizationId,
      recipientOrgId: input.integratorOrgId,
      dispatchType: 'COM_PEDIDO',
      actorId: session.userId,
    });

    let totalUnits = 0;
    for (const entry of activeEntries) {
      const { matchedIds, uniqueSerials, pendingRequest } = await validateAndLoadGestorDispatch(tx, session, {
        serialNumbers: entry.serialNumbers, integratorOrgId: input.integratorOrgId, requestId: entry.requestId,
      });
      if (!pendingRequest) throw new NotFoundError('Solicitação de remessa não encontrada.');

      const updated = await tx.equipmentInventory.updateMany({
        where: { id: { in: matchedIds }, distributorOrgId: session.organizationId, status: 'ESTOQUE_GESTOR' },
        data: { assignedOrgId: input.integratorOrgId, status: 'EM_TRANSITO_INTEGRADOR', reservedForRequestId: null, updatedBy: session.userId },
      });
      if (updated.count !== matchedIds.length) {
        throw new ConflictError('Conflito de concorrência: parte dos seriais já foi movimentada.');
      }
      await recordEquipmentMovements(
        tx,
        matchedIds.map((inventoryId) => ({
          inventoryId, fromStatus: 'ESTOQUE_GESTOR', toStatus: 'EM_TRANSITO_INTEGRADOR',
          fromOrgId: session.organizationId, toOrgId: input.integratorOrgId,
          requestId: pendingRequest.id, dispatchDocumentId, actorId: session.userId,
          reason: 'Despacho agrupado de Kit do Gestor Distribuidor para Integrador',
        })),
      );
      await finalizeGestorRequestFulfillment(tx, session, pendingRequest, matchedIds, uniqueSerials);
      totalUnits += updated.count;
    }

    await recordEquipmentAudit(tx, session, { action: 'DISPATCH_GESTOR_KIT_GROUP', entityType: 'EquipmentRequest', entityId: activeEntries[0]?.requestId ?? input.integratorOrgId, after: { integratorOrgId: input.integratorOrgId, requestCount: activeEntries.length, totalUnits } });
    await notifyEquipmentDispatched(tx, { targetOrgId: input.integratorOrgId, toDistributor: false, count: totalUnits, requestId: activeEntries[0]?.requestId ?? null, resolvedTargetOrgId: session.organizationId, actorId: session.userId });
    return { requestCount: activeEntries.length, totalUnits };
  });
}
