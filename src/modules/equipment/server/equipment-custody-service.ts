import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { assertCanDispatchToIntegrator } from '../domain/custody-rules';
import {
  finalizeGestorRequestFulfillment,
  validateAndLoadGestorDispatch,
} from './equipment-gestor-request-fulfill';
import { resolveOrCreateDispatchDocumentId } from './dispatch-document-service';
import { emitGestorComodatoIfApplicable } from './equipment-comodato-dispatch';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { recordEquipmentAudit } from './equipment-audit';
import { assertComodatoFirstInstallmentPaid } from '@/modules/billing/server/comodato-dispatch-gate';

export async function dispatchHardwareFromGestor(
  session: Session,
  input: {
    readonly serialNumbers: readonly string[];
    readonly integratorOrgId: string;
    readonly requestId?: string;
    readonly transportInvoiceNumber?: string | null;
  },
) {
  assertAuthorized(session, 'equipment:dispatch');

  return executeTenantTransaction(session, 'equipment:dispatch', async (tx) => {
    const integrator = await tx.organization.findUnique({
      where: { id: input.integratorOrgId },
      select: { id: true, isDistributor: true, managerId: true },
    });
    if (!integrator) throw new Error('Integrador de destino não encontrado.');
    assertCanDispatchToIntegrator(integrator, session.organizationId);

    const { matchedIds, matchedProductId, uniqueSerials, pendingRequest } = await validateAndLoadGestorDispatch(tx, session, input);
    await assertComodatoFirstInstallmentPaid(tx, {
      requestId: pendingRequest?.id ?? null,
      toDistributor: false,
      requireRequest: true,
    });

    const updateResult = await tx.equipmentInventory.updateMany({
      where: {
        id: { in: matchedIds },
        distributorOrgId: session.organizationId,
        status: 'ESTOQUE_GESTOR',
      },
      data: { assignedOrgId: input.integratorOrgId, status: 'EM_TRANSITO_INTEGRADOR', updatedBy: session.userId },
    });
    if (updateResult.count !== matchedIds.length) {
      throw new Error('Conflito de concorrência: parte dos seriais já foi movimentada.');
    }

    const dispatchDocumentId = await resolveOrCreateDispatchDocumentId(tx, {
      documentNumber: input.transportInvoiceNumber,
      issuerOrgId: session.organizationId,
      recipientOrgId: input.integratorOrgId,
      dispatchType: pendingRequest ? 'COM_PEDIDO' : 'AVULSO',
      actorId: session.userId,
    });

    await recordEquipmentMovements(
      tx,
      matchedIds.map((inventoryId) => ({
        inventoryId,
        fromStatus: 'ESTOQUE_GESTOR',
        toStatus: 'EM_TRANSITO_INTEGRADOR',
        fromOrgId: session.organizationId,
        toOrgId: input.integratorOrgId,
        requestId: pendingRequest?.id ?? null,
        dispatchDocumentId,
        actorId: session.userId,
        reason: 'Despacho do Gestor Distribuidor para Integrador',
      })),
    );

    if (pendingRequest) {
      await finalizeGestorRequestFulfillment(tx, session, pendingRequest, matchedIds, uniqueSerials);
    }
    await emitGestorComodatoIfApplicable(tx, {
      integratorOrgId: input.integratorOrgId,
      managerOrgId: session.organizationId,
      equipmentRequestId: pendingRequest?.id ?? null,
      dispatchDocumentId,
      productId: pendingRequest?.productId ?? matchedProductId,
      quantity: pendingRequest ? pendingRequest.quantity : matchedIds.length,
      actorId: session.userId,
    });
    await recordEquipmentAudit(tx, session, {
      action: 'DISPATCH_GESTOR_EQUIPMENT',
      entityType: 'EquipmentInventory',
      entityId: matchedIds[0] ?? input.integratorOrgId,
      after: { count: updateResult.count, integratorOrgId: input.integratorOrgId, requestId: pendingRequest?.id ?? null },
    });

    return updateResult;
  });
}

export { confirmHardwareReceipt } from './equipment-receipt-service';
export { returnHardwareToGestor } from './equipment-return-service';
