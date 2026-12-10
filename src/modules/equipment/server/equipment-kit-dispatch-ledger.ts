import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { resolveOrCreateDispatchDocumentId } from './dispatch-document-service';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { finalizeKitDispatchPostHook } from './equipment-kit-post-hook';
import { recordEquipmentAudit } from './equipment-audit';

export async function recordKitDispatchAndHook(
  tx: Prisma.TransactionClient,
  session: Session,
  input: {
    readonly parent: { readonly id: string; readonly serialNumber: string; readonly productId: string; readonly distributorOrgId: string | null };
    readonly componentIds: readonly string[];
    readonly integratorOrgId: string;
    readonly transportInvoiceNumber?: string | null;
    readonly pendingRequest: {
      readonly id: string;
      readonly quantity: number;
      readonly remaining: number;
      readonly responseNotes?: string | null;
    } | null;
  },
): Promise<string | null> {
  const dispatchDocumentId = await resolveOrCreateDispatchDocumentId(tx, {
    documentNumber: input.transportInvoiceNumber,
    issuerOrgId: input.parent.distributorOrgId ?? session.organizationId,
    recipientOrgId: input.integratorOrgId,
    dispatchType: input.pendingRequest ? 'COM_PEDIDO' : 'AVULSO',
    actorId: session.userId,
  });

  const allIds = [input.parent.id, ...input.componentIds];
  await recordEquipmentMovements(
    tx,
    allIds.map((inventoryId) => ({
      inventoryId,
      fromStatus: 'ESTOQUE_GESTOR',
      toStatus: 'EM_TRANSITO_INTEGRADOR',
      fromOrgId: input.parent.distributorOrgId,
      toOrgId: input.integratorOrgId,
      requestId: input.pendingRequest?.id ?? null,
      dispatchDocumentId,
      actorId: session.userId,
      reason: `Montagem de kit (S/N ${input.parent.serialNumber} + ${input.componentIds.length} câmeras)`,
    })),
  );

  await finalizeKitDispatchPostHook(tx, session, {
    parent: input.parent,
    componentCount: input.componentIds.length,
    integratorOrgId: input.integratorOrgId,
    dispatchDocumentId,
    pendingRequest: input.pendingRequest,
  });

  await recordEquipmentAudit(tx, session, {
    action: 'ASSEMBLE_DISPATCH_KIT',
    entityType: 'EquipmentInventory',
    entityId: input.parent.id,
    after: {
      parentSerial: input.parent.serialNumber,
      componentCount: input.componentIds.length,
      integratorOrgId: input.integratorOrgId,
      requestId: input.pendingRequest?.id ?? null,
    },
  });

  return dispatchDocumentId;
}
