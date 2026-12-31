import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { EquipmentStatus } from '../domain/equipment-status';
import { validateReturnTransition } from '../domain/custody-rules';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { recordEquipmentAudit } from './equipment-audit';
import { cleanupReturnedContractItems } from './equipment-return-contract-cleanup';
import { cleanupReturnedComodatoLinks } from './equipment-return-comodato-cleanup';
import { resolveEquipmentRmaOpened } from './equipment-custody-notification-resolvers';
import {
  buildReturnCustodyPayload,
  releaseReturnedComponents,
} from './equipment-return-components';

function assertReturnAllowed(valid: boolean, error?: string): void { if (!valid) throw new ConflictError(error ?? 'Transição de devolução inválida.'); }

export async function returnHardwareToGestor(session: Session, serialNumber: string) {
  assertAuthorized(session, 'equipment:return');
  const trimmedSerial = serialNumber.trim();
  if (!trimmedSerial) throw new ValidationError('Número de série não informado.');

  return executeTenantTransaction(session, 'equipment:return', async (tx) => {
    const existing = await tx.equipmentInventory.findUnique({
      where: { serialNumber: trimmedSerial },
      select: {
        id: true, serialNumber: true, status: true, currentConsumerAccountId: true,
        distributorOrgId: true, assignedOrgId: true, parentInventoryId: true,
        bundleComponents: { select: { id: true, serialNumber: true, status: true } },
      },
    });
    if (!existing) throw new NotFoundError('Equipamento não encontrado.');
    const isSuporteDirect = session.role === 'SUPORTE' && (existing.distributorOrgId === null || existing.status === 'RMA_DEFEITO');
    if (!isSuporteDirect && existing.distributorOrgId !== session.organizationId) {
      throw new ForbiddenError('Apenas o gestor distribuidor responsável pode recolher este totem.');
    }
    if (existing.parentInventoryId) {
      throw new ValidationError('Componentes acoplados devem ser devolvidos junto com o equipamento principal.');
    }

    const transition = validateReturnTransition(existing.status, isSuporteDirect ? 'SUPORTE' : 'GESTOR');
    assertReturnAllowed(transition.valid, transition.error);
    const nextParentStatus = transition.nextStatus as EquipmentStatus;
    const clearDistributor = nextParentStatus === 'EM_ESTOQUE' || nextParentStatus === 'BAIXADO';

    if (existing.currentConsumerAccountId) {
      const serials = [existing.serialNumber, ...existing.bundleComponents.map((comp) => comp.serialNumber)];
      await cleanupReturnedContractItems(
        tx,
        session,
        existing.currentConsumerAccountId,
        serials,
        new Date(),
      );
    }

    const updatedParent = await tx.equipmentInventory.updateMany({
      where: { id: existing.id, status: existing.status },
      data: buildReturnCustodyPayload(nextParentStatus, session.userId, clearDistributor),
    });
    if (updatedParent.count !== 1) throw new ConflictError('Conflito de concorrência ao recolher equipamento.');

    const healthyTarget: EquipmentStatus = isSuporteDirect ? 'EM_ESTOQUE' : 'ESTOQUE_GESTOR';
    const { healthy, defective } = await releaseReturnedComponents(
      tx, existing.bundleComponents, healthyTarget, clearDistributor, session.userId,
    );
    await cleanupReturnedComodatoLinks(
      tx,
      [existing.id, ...healthy.map((comp) => comp.id), ...defective.map((comp) => comp.id)],
      new Date(),
    );
    if (existing.status === 'RMA_DEFEITO') {
      await resolveEquipmentRmaOpened(tx, { serialNumber: existing.serialNumber, actorId: session.userId });
    }

    if (typeof tx.equipmentRequestFulfillment?.deleteMany === 'function') {
      await tx.equipmentRequestFulfillment.deleteMany({
        where: { inventoryId: existing.id, request: { status: 'PENDENTE' } },
      });
    }

    const movements = [
      { id: existing.id, from: existing.status as EquipmentStatus, to: nextParentStatus },
      ...healthy.map((comp) => ({ id: comp.id, from: comp.status as EquipmentStatus, to: healthyTarget })),
      ...defective.map((comp) => ({ id: comp.id, from: comp.status as EquipmentStatus, to: comp.status as EquipmentStatus })),
    ];
    await recordEquipmentMovements(
      tx,
      movements.map((entry) => ({
        inventoryId: entry.id,
        fromStatus: entry.from,
        toStatus: entry.to,
        fromOrgId: existing.assignedOrgId,
        toOrgId: session.organizationId,
        actorId: session.userId,
        reason: isSuporteDirect ? 'Recolhimento direto ao Suporte Central' : 'Devolução reversa ao Gestor Distribuidor',
      })),
    );

    await recordEquipmentAudit(tx, session, {
      action: 'RETURN_EQUIPMENT',
      entityType: 'EquipmentInventory',
      entityId: existing.id,
      before: { status: existing.status, assignedOrgId: existing.assignedOrgId },
      after: { status: nextParentStatus, returnedCount: movements.length },
    });

    return { serialNumber: existing.serialNumber, status: nextParentStatus, returnedCount: movements.length };
  });
}
