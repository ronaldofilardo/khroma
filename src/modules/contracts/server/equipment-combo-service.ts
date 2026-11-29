import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createEquipmentComboInputSchema } from '../combo-types';
import { createComboEquipmentEntry } from './equipment-combo-item-service';
import { CRM_APP_SERVICE_CODE } from '../domain/consumer-crm';

export async function createEquipmentCombo(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  if (session.scope !== 'INTEGRADOR') throw new ForbiddenError('Painel exclusivo do Integrador.');

  const parsed = createEquipmentComboInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para o combo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const account = await tx.consumerAccount.findFirst({
      where: {
        id: input.consumerAccountId,
        organizationId: session.organizationId,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const now = new Date();
    const combo = await tx.equipmentCombo.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        name: input.name,
      },
    });
    const members = [];
    for (const equipment of input.items) {
      members.push(
        await createComboEquipmentEntry(
          tx,
          session,
          account.id,
          combo.id,
          equipment,
          now,
        ),
      );
    }
    const services = [];
    for (const serviceId of input.serviceIds) {
      const service = await tx.product.findFirst({
        where: {
          id: serviceId,
          active: true,
          deletedAt: null,
          isHardware: false,
        },
        select: {
          id: true,
          code: true,
          name: true,
          licensePrices: { orderBy: { validFrom: 'desc' } },
        },
      });
      if (service === null || service.code === CRM_APP_SERVICE_CODE) {
        throw new NotFoundError('Serviço homologado não encontrado.');
      }

      const hasCurrentPrice = findCurrentLicensePrice(service.licensePrices, now) !== null;
      const isEnabled = hasCurrentPrice;
      const serviceItem = await tx.contractItem.create({
        data: {
          organizationId: session.organizationId,
          consumerAccountId: account.id,
          productId: service.id,
          equipmentComboId: combo.id,
          description: `Serviço ${service.name} (vinculado ao combo ${combo.name})`,
          status: isEnabled ? 'LIGADO' : 'DESLIGADO',
          enabledAt: isEnabled ? now : null,
          disabledAt: isEnabled ? null : now,
        },
      });
      services.push({
        id: serviceItem.id,
        productId: service.id,
        productCode: service.code,
        status: isEnabled ? 'LIGADO' as const : 'DESLIGADO' as const,
      });
    }

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_EQUIPMENT_COMBO',
      entityType: 'EquipmentCombo',
      entityId: combo.id,
      after: { consumerAccountId: account.id, name: combo.name, members, services },
    });

    return { combo, members, services };
  });
}
