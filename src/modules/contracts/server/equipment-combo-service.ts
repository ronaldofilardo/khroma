import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createEquipmentComboInputSchema } from '../combo-types';
import { createComboEquipmentEntry } from './equipment-combo-item-service';
import {
  createGroupedEquipmentRequestsForCombo,
  expandComboMembers,
} from './combo-equipment-request-service';
import { createComboSharedServices } from './equipment-combo-shared-services';

export async function createEquipmentCombo(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');

  const parsed = createEquipmentComboInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para a personalização.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (account === null) throw new NotFoundError('Conta de cliente não encontrada.');

    const now = new Date();
    const combo = await tx.equipmentCombo.create({
      data: { organizationId: session.organizationId, consumerAccountId: account.id, name: input.name },
    });
    const members = [];
    for (const equipment of expandComboMembers(input.items)) {
      members.push(await createComboEquipmentEntry(tx, session, account.id, combo.id, equipment, now));
    }
    const requestedCount = await createGroupedEquipmentRequestsForCombo(
      tx, session, account.id, combo.name, input.items,
    );
    const hardwareProductIds = [...new Set(members.map((member) => member.productId))];
    const services = await createComboSharedServices(tx, session, {
      consumerAccountId: account.id,
      comboId: combo.id,
      comboName: combo.name,
      hardwareProductIds,
      serviceIds: input.serviceIds,
      now,
    });

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_EQUIPMENT_COMBO',
      entityType: 'EquipmentCombo',
      entityId: combo.id,
      after: { consumerAccountId: account.id, name: combo.name, members, services },
    });

    return { combo, members, services, requestedCount };
  });
}
