import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { validateCentralDispatch } from '../domain/batch-rules';
import { resolveOrCreateDispatchDocumentId } from './dispatch-document-service';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { notifyEquipmentDispatched } from './equipment-custody-notifications';
import { assertInventoriesNotReservedForOtherRequest } from './demand-allocation-dispatch';

/** Despacha estoque central para o distribuidor (EM_ESTOQUE → EM_TRANSITO_GESTOR). */
export async function dispatchCentralStockToDistributor(
  session: Session,
  input: {
    readonly serialNumbers: readonly string[];
    readonly distributorOrgId: string;
    readonly transportInvoiceNumber?: string | null;
  },
) {
  assertAuthorized(session, 'equipment:dispatch');
  const uniqueSerials = [...new Set(input.serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
  if (uniqueSerials.length === 0) throw new ValidationError('Selecione ao menos um equipamento para despacho.');

  return executeTenantTransaction(session, 'equipment:dispatch', async (tx) => {
    const distributor = await tx.organization.findUnique({
      where: { id: input.distributorOrgId },
      select: { id: true, isDistributor: true, deletedAt: true },
    });
    if (distributor?.deletedAt) throw new ValidationError('Distribuidor inativo ou excluído.');
    const validation = validateCentralDispatch({
      distributor,
      currentStatus: 'EM_ESTOQUE',
    });
    if (!validation.valid) throw new ValidationError(validation.error ?? 'Despacho inválido.');

    const matched = await tx.equipmentInventory.findMany({
      where: { serialNumber: { in: uniqueSerials }, status: 'EM_ESTOQUE', parentInventoryId: null },
      select: { id: true, serialNumber: true },
    });
    if (matched.length !== uniqueSerials.length) {
      throw new ConflictError('Um ou mais seriais não estão disponíveis em EM_ESTOQUE.');
    }

    const matchedIds = matched.map((record) => record.id);
    await assertInventoriesNotReservedForOtherRequest(tx, matchedIds, null);
    const updated = await tx.equipmentInventory.updateMany({
      where: { id: { in: matchedIds }, status: 'EM_ESTOQUE' },
      data: {
        distributorOrgId: input.distributorOrgId,
        status: 'EM_TRANSITO_GESTOR',
        updatedBy: session.userId,
      },
    });
    if (updated.count !== matchedIds.length) {
      throw new ConflictError('Conflito de concorrência: parte dos seriais já foi despachada.');
    }

    const dispatchDocumentId = await resolveOrCreateDispatchDocumentId(tx, {
      documentNumber: input.transportInvoiceNumber,
      issuerOrgId: session.organizationId,
      recipientOrgId: input.distributorOrgId,
      dispatchType: 'AVULSO',
      actorId: session.userId,
    });

    await recordEquipmentMovements(
      tx,
      matchedIds.map((inventoryId) => ({
        inventoryId,
        fromStatus: 'EM_ESTOQUE',
        toStatus: 'EM_TRANSITO_GESTOR',
        fromOrgId: session.organizationId,
        toOrgId: input.distributorOrgId,
        dispatchDocumentId,
        actorId: session.userId,
        reason: 'Despacho avulso do Suporte Central para Distribuidor',
      })),
    );
    await notifyEquipmentDispatched(tx, {
      targetOrgId: input.distributorOrgId, toDistributor: true,
      count: updated.count, actorId: session.userId,
    });

    return updated;
  });
}
