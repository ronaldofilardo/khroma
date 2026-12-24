import { ConflictError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateKitAssemblyContext,
  type KitAssemblyInput,
} from './equipment-kit-assembly-validation';
import { recordKitDispatchAndHook } from './equipment-kit-dispatch-ledger';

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
      select: { id: true, serialNumber: true, reservedForRequestId: true },
    });

    if (components.length !== trimmedComponents.length) {
      throw new ConflictError('Um ou mais componentes não foram encontrados no estoque do distribuidor, não correspondem ao modelo da câmera ou já estão acoplados.');
    }
    const blockedComponent = components.find(
      (comp) => comp.reservedForRequestId && comp.reservedForRequestId !== pendingRequest?.id,
    );
    if (blockedComponent) {
      throw new ConflictError(`O serial ${blockedComponent.serialNumber} está reservado para outro pedido escalado.`);
    }

    const componentIds = components.map((component) => component.id);
    const updatedComponents = await tx.equipmentInventory.updateMany({
      where: { id: { in: componentIds }, status: 'ESTOQUE_GESTOR', parentInventoryId: null },
      data: {
        parentInventoryId: parent.id,
        assignedOrgId: input.integratorOrgId,
        status: 'EM_TRANSITO_INTEGRADOR',
        reservedForRequestId: null,
        updatedBy: session.userId,
      },
    });
    if (updatedComponents.count !== componentIds.length) {
      throw new ConflictError('Conflito de concorrência ao acoplar componentes.');
    }

    const updatedParent = await tx.equipmentInventory.updateMany({
      where: { id: parent.id, status: 'ESTOQUE_GESTOR' },
      data: {
        assignedOrgId: input.integratorOrgId,
        status: 'EM_TRANSITO_INTEGRADOR',
        reservedForRequestId: null,
        updatedBy: session.userId,
      },
    });
    if (updatedParent.count !== 1) {
      throw new ConflictError('Conflito de concorrência ao despachar equipamento principal.');
    }

    await recordKitDispatchAndHook(tx, session, {
      parent,
      componentIds,
      integratorOrgId: input.integratorOrgId,
      transportInvoiceNumber: input.transportInvoiceNumber,
      pendingRequest,
    });
    return { parentSerial: parent.serialNumber, componentCount: components.length, integratorOrgId: input.integratorOrgId };
  });
}
