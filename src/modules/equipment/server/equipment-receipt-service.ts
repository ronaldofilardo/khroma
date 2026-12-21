import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateReceiptTransition } from '../domain/custody-rules';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { findLatestDispatchOriginByInventory } from './equipment-movement-lookup';
import { reopenEscalatedOriginsOnReceipt, type ReopenedRequestSummary } from './equipment-receipt-reopen-service';
import { recordEquipmentAudit } from './equipment-audit';
import { notifyEquipmentReceiptConfirmed } from './equipment-custody-notifications';

export async function confirmHardwareReceipt(
  session: Session,
  serialNumbers: readonly string[],
  stage: 'GESTOR' | 'INTEGRADOR',
) {
  assertAuthorized(session, 'equipment:receive');
  const uniqueSerials = [...new Set(serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
  if (uniqueSerials.length === 0) throw new Error('Nenhum número de série informado.');

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const records = await tx.equipmentInventory.findMany({
      where: { serialNumber: { in: uniqueSerials } },
      select: {
        id: true, serialNumber: true, status: true, distributorOrgId: true,
        assignedOrgId: true, parentInventoryId: true,
        _count: { select: { bundleComponents: true } },
      },
    });

    if (records.some((record) => record.parentInventoryId !== null)) {
      throw new Error('Componentes acoplados devem ser conferidos junto ao kit principal.');
    }
    if (stage === 'INTEGRADOR' && records.some((record) => record._count.bundleComponents > 0)) {
      throw new Error('Kits devem ser recebidos via conferência de seriais do kit.');
    }

    const validRecords = records.filter((record) => {
      const isOwner = stage === 'GESTOR'
        ? record.distributorOrgId === session.organizationId
        : record.assignedOrgId === session.organizationId;
      return isOwner && validateReceiptTransition(record.status, stage).valid;
    });

    if (validRecords.length !== uniqueSerials.length) {
      throw new Error('Um ou mais seriais não estão elegíveis para recebimento nesta organização.');
    }

    const fromStatus = stage === 'GESTOR' ? ('EM_TRANSITO_GESTOR' as const) : ('EM_TRANSITO_INTEGRADOR' as const);
    const nextStatus = stage === 'GESTOR' ? ('ESTOQUE_GESTOR' as const) : ('CONSIGNADO_INTEGRADOR' as const);
    const validIds = validRecords.map((record) => record.id);
    const originByInventory = await findLatestDispatchOriginByInventory(tx, validIds, fromStatus);

    const updated = await tx.equipmentInventory.updateMany({
      where: { id: { in: validIds }, status: fromStatus },
      data: { status: nextStatus, updatedBy: session.userId },
    });
    if (updated.count !== validIds.length) {
      throw new Error('Conflito de concorrência ao confirmar recebimento.');
    }

    await recordEquipmentMovements(
      tx,
      validRecords.map((record) => {
        const origin = originByInventory.get(record.id);
        return {
          inventoryId: record.id,
          fromStatus,
          toStatus: nextStatus,
          fromOrgId: origin?.fromOrgId ?? (stage === 'INTEGRADOR' ? record.distributorOrgId : null),
          toOrgId: session.organizationId,
          requestId: origin?.requestId ?? null,
          actorId: session.userId,
          reason: stage === 'GESTOR' ? 'Recebimento confirmado pelo Gestor' : 'Recebimento confirmado pelo Integrador',
        };
      }),
    );

    let reopenedRequests: readonly ReopenedRequestSummary[] = [];
    if (stage === 'GESTOR') {
      const serialsByRequest = new Map<string, string[]>();
      for (const record of validRecords) {
        const reqId = originByInventory.get(record.id)?.requestId;
        if (!reqId) continue;
        const list = serialsByRequest.get(reqId) ?? [];
        list.push(record.serialNumber);
        serialsByRequest.set(reqId, list);
      }
      if (serialsByRequest.size > 0) {
        reopenedRequests = await reopenEscalatedOriginsOnReceipt(tx, serialsByRequest, session.userId);
      }
    }

    await recordEquipmentAudit(tx, session, { action: 'CONFIRM_EQUIPMENT_RECEIPT', entityType: 'EquipmentInventory', entityId: validIds[0] ?? session.organizationId, after: { stage, count: updated.count, serialNumbers: validRecords.map((record) => record.serialNumber) } });
    const firstRecord = validRecords[0];
    const originOrgId = resolveFirstReceiptOrigin(originByInventory, firstRecord);
    await notifyEquipmentReceiptConfirmed(tx, { stage, receiverOrgId: session.organizationId, originOrgId, count: updated.count, actorId: session.userId });
    return { ...updated, reopenedRequests };
  });
}

function resolveFirstReceiptOrigin(
  originByInventory: ReadonlyMap<string, { readonly fromOrgId: string | null }>,
  firstRecord: { readonly id: string; readonly distributorOrgId: string | null } | undefined,
): string | null {
  if (!firstRecord) return null;
  return originByInventory.get(firstRecord.id)?.fromOrgId ?? firstRecord.distributorOrgId ?? null;
}
