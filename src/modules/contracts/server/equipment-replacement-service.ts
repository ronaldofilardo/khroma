import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import {
  lockConsumerAccount,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { createComboEquipmentEntry } from './equipment-combo-item-service';
import { replaceComboEquipmentInputSchema } from '../combo-types';
import { assertRmaSerialsDistinct, syncRmaEquipmentInventory } from './equipment-rma-sync';

export async function replaceComboEquipment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');

  const parsed = replaceComboEquipmentInputSchema.safeParse(rawInput);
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
    if (oldAsset === null || !oldAsset.product.isHardware || oldAsset.equipmentComboId === null) {
      throw new NotFoundError('Equipamento da personalização não encontrado.');
    }
    if (oldAsset.replacedByItemId !== null) {
      throw new ConflictError('Este equipamento já foi substituído.');
    }

    const newSerial = input.replacement.kind === 'catalog' ? input.replacement.serialNumber.trim() : null;
    assertRmaSerialsDistinct(oldAsset.serialNumber, newSerial);

    const now = new Date();
    await tx.contractItem.update({
      where: { id: oldAsset.id },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });
    await tx.contractItem.updateMany({
      where: { parentItemId: oldAsset.id, deletedAt: null },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });

    const replacement = await createComboEquipmentEntry(
      tx,
      session,
      input.consumerAccountId,
      oldAsset.equipmentComboId,
      input.replacement,
      now,
    );
    await syncRmaEquipmentInventory(tx, {
      oldSerial: oldAsset.serialNumber,
      newSerial,
      organizationId: session.organizationId,
      consumerAccountId: input.consumerAccountId,
      actorId: session.userId,
    });
    await tx.contractItem.update({
      where: { id: oldAsset.id },
      data: { replacedByItemId: replacement.id },
    });
    await reconcileConsumerAccountCrmService(tx, session, input.consumerAccountId, now);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REPLACE_COMBO_EQUIPMENT',
      entityType: 'EquipmentCombo',
      entityId: oldAsset.equipmentComboId,
      before: { contractItemId: oldAsset.id, status: oldAsset.status },
      after: {
        replacedByItemId: replacement.id,
        status: replacement.status,
        reason: 'EQUIPMENT_REPLACEMENT',
      },
    });

    return replacement;
  });
}
