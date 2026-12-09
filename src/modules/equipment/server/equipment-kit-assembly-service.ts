import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateKitAssemblyContext,
  type KitAssemblyInput,
} from './equipment-kit-assembly-validation';
import { recordEquipmentMovements, recordRequestFulfillments } from './equipment-movement-ledger';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';
import { recordEquipmentAudit } from './equipment-audit';

export async function assembleAndDispatchKit(
  session: Session,
  input: KitAssemblyInput,
) {
  assertAuthorized(session, 'equipment:dispatch');

  return executeTenantTransaction(session, 'equipment:dispatch', async (tx) => {
    const { parent, pendingRequest } = await validateKitAssemblyContext(tx, session, input);
    const trimmedComponents = input.componentSerials.map((serial) => serial.trim());

    const components = await tx.equipmentInventory.findMany({
      where: {
        serialNumber: { in: trimmedComponents },
        distributorOrgId: parent.distributorOrgId,
        status: 'ESTOQUE_GESTOR',
        parentInventoryId: null,
        ...(pendingRequest?.kitCameraProductId ? { productId: pendingRequest.kitCameraProductId } : {}),
      },
      select: { id: true, serialNumber: true },
    });

    if (components.length !== trimmedComponents.length) {
      throw new Error('Um ou mais componentes não foram encontrados no estoque do distribuidor, não correspondem ao modelo da câmera ou já estão acoplados.');
    }

    const componentIds = components.map((component) => component.id);
    const updatedComponents = await tx.equipmentInventory.updateMany({
      where: { id: { in: componentIds }, status: 'ESTOQUE_GESTOR', parentInventoryId: null },
      data: {
        parentInventoryId: parent.id,
        assignedOrgId: input.integratorOrgId,
        status: 'EM_TRANSITO_INTEGRADOR',
        updatedBy: session.userId,
      },
    });
    if (updatedComponents.count !== componentIds.length) {
      throw new Error('Conflito de concorrência ao acoplar componentes.');
    }

    const updatedParent = await tx.equipmentInventory.updateMany({
      where: { id: parent.id, status: 'ESTOQUE_GESTOR' },
      data: {
        assignedOrgId: input.integratorOrgId,
        status: 'EM_TRANSITO_INTEGRADOR',
        updatedBy: session.userId,
      },
    });
    if (updatedParent.count !== 1) {
      throw new Error('Conflito de concorrência ao despachar equipamento principal.');
    }

    const allIds = [parent.id, ...componentIds];
    await recordEquipmentMovements(
      tx,
      allIds.map((inventoryId) => ({
        inventoryId,
        fromStatus: 'ESTOQUE_GESTOR',
        toStatus: 'EM_TRANSITO_INTEGRADOR',
        fromOrgId: parent.distributorOrgId,
        toOrgId: input.integratorOrgId,
        requestId: pendingRequest?.id ?? null,
        actorId: session.userId,
        reason: `Montagem de kit (S/N ${parent.serialNumber} + ${components.length} câmeras)`,
      })),
    );

    if (pendingRequest) {
      await recordRequestFulfillments(tx, pendingRequest.id, [parent.id], session.userId);
      const outcome = calculateRequestFulfillment(
        pendingRequest.remaining,
        1,
        `${parent.serialNumber} (+${components.length} câmeras)`,
        pendingRequest.responseNotes ?? null,
      );
      await tx.equipmentRequest.update({
        where: { id: pendingRequest.id },
        data: {
          status: outcome.nextStatus,
          responseNotes: outcome.note,
          resolvedAt: outcome.isPartial ? null : new Date(),
          updatedBy: session.userId,
        },
      });
    }

    await recordEquipmentAudit(tx, session, {
      action: 'ASSEMBLE_DISPATCH_KIT', entityType: 'EquipmentInventory', entityId: parent.id,
      after: { parentSerial: parent.serialNumber, componentCount: components.length, integratorOrgId: input.integratorOrgId, requestId: pendingRequest?.id ?? null },
    });
    return { parentSerial: parent.serialNumber, componentCount: components.length, integratorOrgId: input.integratorOrgId };
  });
}
