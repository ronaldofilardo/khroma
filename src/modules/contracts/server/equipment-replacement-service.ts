import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createKitEquipmentEntry } from './equipment-kit-item-service';
import { replaceKitEquipmentInputSchema } from '../kit-types';
import { assertRmaSerialsDistinct, syncRmaEquipmentInventory } from './equipment-rma-sync';
import { syncRmaEquipmentServices } from './equipment-rma-service-sync';
import { reconcileOpenRequestsOnAssetRemoval } from './contract-item-request-guard';
import { clearItemLocationOnSwap } from '@/modules/locations/server/location-reset-service';
import { notifyEquipmentRmaOpened } from '@/modules/equipment/server/equipment-custody-notifications';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

export async function replaceKitEquipment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');

  const parsed = replaceKitEquipmentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para substituição.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const oldAsset = await tx.contractItem.findFirst({
      where: {
        id: input.oldItemId,
        consumerAccountId: input.consumerAccountId,
        organizationId: session.organizationId,
        deletedAt: null,
        parentItemId: null,
      },
      include: { product: { select: { isHardware: true } } },
    });
    if (
      oldAsset === null ||
      (!oldAsset.isThirdPartyHardware && !oldAsset.product?.isHardware) ||
      oldAsset.equipmentKitId === null
    ) {
      throw new NotFoundError('Equipamento do kit não encontrado.');
    }
    if (oldAsset.replacedByItemId !== null) {
      throw new ConflictError('Este equipamento já foi substituído.');
    }

    const newSerial = input.replacement.kind === 'catalog' ? input.replacement.serialNumber.trim() : null;
    assertRmaSerialsDistinct(oldAsset.serialNumber, newSerial);

    const now = new Date();
    await reconcileOpenRequestsOnAssetRemoval(tx, {
      contractItemId: oldAsset.id, organizationId: session.organizationId, userId: session.userId,
      now, cancelReason: 'Cancelado automaticamente após substituição do ativo no kit.', actionLabel: 'substituir',
    });
    await tx.contractItem.update({
      where: { id: oldAsset.id },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });
    await tx.contractItem.updateMany({
      where: { parentItemId: oldAsset.id, deletedAt: null },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });

    const replacement = await createKitEquipmentEntry(
      tx, session, input.consumerAccountId, oldAsset.equipmentKitId, input.replacement, now,
    );
    const { migratedServices, requiredServices } = await syncRmaEquipmentServices(tx, session, {
      oldItemId: oldAsset.id,
      replacement,
      consumerAccountId: input.consumerAccountId,
      kitId: oldAsset.equipmentKitId,
      now,
    });
    await syncRmaEquipmentInventory(tx, {
      oldSerial: oldAsset.serialNumber,
      newSerial,
      organizationId: session.organizationId,
      consumerAccountId: input.consumerAccountId,
      actorId: session.userId,
    });
    await tx.contractItem.update({ where: { id: oldAsset.id }, data: { replacedByItemId: replacement.id } });
    await clearItemLocationOnSwap(tx, {
      contractItemId: oldAsset.id, organizationId: session.organizationId,
      actorUserId: session.userId, reason: 'Substituição de equipamento (RMA) no kit.',
    });
    await reconcileConsumerAccountCrmService(tx, session, input.consumerAccountId, now);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REPLACE_KIT_EQUIPMENT', entityType: 'EquipmentKit', entityId: oldAsset.equipmentKitId,
      before: { contractItemId: oldAsset.id, status: oldAsset.status },
      after: { replacedByItemId: replacement.id, status: replacement.status, migratedServicesCount: migratedServices.length, requiredServicesCount: requiredServices.length, reason: 'EQUIPMENT_REPLACEMENT' },
    });
    if (oldAsset.serialNumber) {
      await notifyEquipmentRmaOpened(tx, { oldSerial: oldAsset.serialNumber, kitId: oldAsset.equipmentKitId, actorId: session.userId, organizationId: session.organizationId });
    }
    await emitXeqmateSignalsForItems(tx, { contractItemIds: [oldAsset.id], trigger: 'MANUALLY_DISABLED', authorized: false, status: 'HARDWARE_INACTIVE', reason: 'Equipamento substituído por RMA.' });

    return { ...replacement, migratedServices: [...migratedServices, ...requiredServices] };
  });
}
