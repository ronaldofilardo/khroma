import type { ActivationConfirmedBy } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { syncInventoriesActivationStatus } from '@/modules/contracts/server/contract-inventory-activation-sync';
import { emitNotificationInTx } from '@/modules/notifications/server/notification-emitter';
import { evaluateRecordLocationGate } from './location-activation-guard';

/**
 * Ativa o ContractItem de hardware vinculado a um ComodatoCharge avulso (sem activationChargeId)
 * ao confirmar o pagamento (manual pelo SUPORTE ou via webhook Asaas), respeitando o gate GPS.
 */
export async function activateStandaloneComodatoHardware(
  tx: TenantTransaction,
  input: {
    readonly organizationId: string;
    readonly comodatoChargeId: string;
    readonly contractItemId: string | null;
    readonly activationChargeId: string | null;
    readonly confirmedBy: ActivationConfirmedBy;
    readonly confirmationReason: string | null;
    readonly actorUserId: string | null;
    readonly now: Date;
  },
): Promise<'ACTIVATED' | 'PENDING_LOCATION' | 'SKIPPED'> {
  if (!input.contractItemId || input.activationChargeId !== null) return 'SKIPPED';
  if (typeof tx.contractItem?.findFirst !== 'function') return 'SKIPPED';

  const record = await tx.contractItem.findFirst({
    where: {
      id: input.contractItemId,
      organizationId: input.organizationId,
      deletedAt: null,
      status: 'LIGADO',
      activationStatus: { in: ['AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO'] },
    },
    select: {
      id: true,
      consumerAccountId: true,
      equipmentKitId: true,
      serialNumber: true,
      activationStatus: true,
      latitude: true,
      longitude: true,
      installationPoint: { select: { location: { select: { latitude: true, longitude: true } } } },
      parentItem: { select: { serialNumber: true, latitude: true, longitude: true, installationPoint: { select: { location: { select: { latitude: true, longitude: true } } } } } },
    },
  });
  if (!record) return 'SKIPPED';

  const gate = await evaluateRecordLocationGate(tx, record, record.consumerAccountId, null);
  if (!gate.allowed) {
    await tx.contractItem.update({
      where: { id: record.id, organizationId: input.organizationId },
      data: {
        activationStatus: 'AGUARDANDO_LOCALIZACAO',
        paymentConfirmedAt: input.now,
        confirmedBy: input.confirmedBy,
        confirmationReason: input.confirmationReason,
      },
    });
    await recordAudit(tx, input.actorUserId, input.organizationId, {
      action: 'HOLD_ACTIVATION_PENDING_LOCATION',
      entityType: 'ContractItem',
      entityId: record.id,
      before: { activationStatus: record.activationStatus },
      after: { activationStatus: 'AGUARDANDO_LOCALIZACAO', comodatoChargeId: input.comodatoChargeId, confirmedBy: input.confirmedBy },
    });
    await emitNotificationInTx(tx, {
      targetOrganizationId: input.organizationId,
      type: 'EQUIPMENT_PENDING_LOCATION',
      title: 'Equipamento em comodato aguardando localização',
      body: 'Registre a posição GPS ou ponto interno para concluir a ativação do equipamento.',
      href: `/painel/consumidores/${record.consumerAccountId}`,
      entityType: 'ConsumerAccount',
      entityId: record.consumerAccountId,
      dedupeKey: `location:pending:${record.consumerAccountId}`,
      actorId: input.actorUserId,
    });
    return 'PENDING_LOCATION';
  }

  await tx.contractItem.update({
    where: { id: record.id, organizationId: input.organizationId },
    data: {
      activationStatus: 'ATIVO',
      paymentConfirmedAt: input.now,
      enabledAt: input.now,
      confirmedBy: input.confirmedBy,
      confirmationReason: input.confirmationReason,
    },
  });
  if (record.serialNumber) {
    await syncInventoriesActivationStatus(tx, input.organizationId, [record.serialNumber], 'ATIVO');
  }
  await recordAudit(tx, input.actorUserId, input.organizationId, {
    action: 'ACTIVATE_STANDALONE_COMODATO_HARDWARE',
    entityType: 'ContractItem',
    entityId: record.id,
    before: { activationStatus: record.activationStatus },
    after: { activationStatus: 'ATIVO', comodatoChargeId: input.comodatoChargeId, confirmedBy: input.confirmedBy },
  });
  return 'ACTIVATED';
}
