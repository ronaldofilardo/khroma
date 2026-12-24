import type { Prisma } from '@prisma/client';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { validateKitReceiptVerification } from '../domain/kit-rules';
import type { KitNextConsumerTarget } from '../domain/kit-types';
import { recordEquipmentMovements } from './equipment-movement-ledger';
import { findLatestDispatchOriginByInventory } from './equipment-movement-lookup';
import { recordEquipmentAudit } from './equipment-audit';
import { notifyEquipmentReceiptConfirmed } from './equipment-custody-notifications';

async function resolveKitNextConsumer(
  tx: Prisma.TransactionClient,
  requestId: string | null | undefined,
  parent: { readonly productId: string; readonly serialNumber: string },
): Promise<KitNextConsumerTarget | null> {
  if (!requestId || typeof tx.equipmentRequest?.findUnique !== 'function') return null;
  const req = await tx.equipmentRequest.findUnique({
    where: { id: requestId },
    select: { consumerAccount: { select: { id: true, name: true } } },
  });
  if (!req?.consumerAccount) return null;
  return {
    accountId: req.consumerAccount.id,
    accountName: req.consumerAccount.name,
    productId: parent.productId,
    serialNumber: parent.serialNumber,
  };
}

export async function verifyAndAcceptKit(
  session: Session,
  input: { readonly parentSerial: string; readonly scannedComponentSerials: readonly string[] },
) {
  assertAuthorized(session, 'equipment:receive');

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const parent = await tx.equipmentInventory.findUnique({
      where: { serialNumber: input.parentSerial.trim() },
      include: {
        bundleComponents: { select: { id: true, serialNumber: true, status: true, assignedOrgId: true } },
      },
    });
    if (!parent) throw new NotFoundError(`Equipamento S/N ${input.parentSerial} não encontrado.`);
    if (session.role !== 'SUPORTE' && parent.assignedOrgId !== session.organizationId) {
      throw new ForbiddenError('Este kit não pertence à sua organização.');
    }
    if (parent.status !== 'EM_TRANSITO_INTEGRADOR') {
      throw new ConflictError('Este kit não está em trânsito para o seu integrador.');
    }
    const invalidComp = parent.bundleComponents.some(
      (comp) => comp.status !== 'EM_TRANSITO_INTEGRADOR' || comp.assignedOrgId !== parent.assignedOrgId,
    );
    if (invalidComp) throw new ConflictError('Um ou mais componentes do kit não estão em trânsito para a mesma organização.');

    const expectedSerials = parent.bundleComponents.map((component) => component.serialNumber);
    const verification = validateKitReceiptVerification(expectedSerials, input.scannedComponentSerials);
    if (!verification.verified) {
      const missingMsg = verification.missingSerials.length > 0 ? ` Faltam: ${verification.missingSerials.join(', ')}.` : '';
      const unexpectedMsg = verification.unexpectedSerials.length > 0 ? ` Não esperados: ${verification.unexpectedSerials.join(', ')}.` : '';
      throw new ValidationError(`Divergência na conferência de seriais do kit.${missingMsg}${unexpectedMsg}`);
    }

    const allIds = [parent.id, ...parent.bundleComponents.map((component) => component.id)];
    const originByInventory = await findLatestDispatchOriginByInventory(tx, [parent.id], 'EM_TRANSITO_INTEGRADOR');
    const dispatchOrigin = originByInventory.get(parent.id);
    const updated = await tx.equipmentInventory.updateMany({
      where: { id: { in: allIds }, status: 'EM_TRANSITO_INTEGRADOR' },
      data: { status: 'CONSIGNADO_INTEGRADOR', updatedBy: session.userId },
    });
    if (updated.count !== allIds.length) throw new ConflictError('Conflito de concorrência ao aceitar kit.');

    await recordEquipmentMovements(
      tx,
      allIds.map((inventoryId) => ({
        inventoryId, fromStatus: 'EM_TRANSITO_INTEGRADOR', toStatus: 'CONSIGNADO_INTEGRADOR',
        fromOrgId: dispatchOrigin?.fromOrgId ?? parent.distributorOrgId ?? null,
        toOrgId: parent.assignedOrgId ?? session.organizationId,
        requestId: dispatchOrigin?.requestId ?? null, actorId: session.userId,
        reason: 'Conferência e aceite de kit pelo Integrador',
      })),
    );
    await recordEquipmentAudit(tx, session, {
      action: 'VERIFY_AND_ACCEPT_KIT', entityType: 'EquipmentInventory', entityId: parent.id,
      after: { parentSerial: parent.serialNumber, verifiedCount: parent.bundleComponents.length + 1 },
    });
    await notifyEquipmentReceiptConfirmed(tx, {
      stage: 'INTEGRADOR', receiverOrgId: parent.assignedOrgId ?? session.organizationId,
      originOrgId: dispatchOrigin?.fromOrgId ?? parent.distributorOrgId ?? null,
      count: parent.bundleComponents.length + 1, actorId: session.userId,
    });
    const nextConsumer = await resolveKitNextConsumer(tx, dispatchOrigin?.requestId, parent);
    return {
      parentSerial: parent.serialNumber, verifiedCount: parent.bundleComponents.length + 1,
      allSerials: [parent.serialNumber, ...expectedSerials], nextConsumer,
    };
  });
}
