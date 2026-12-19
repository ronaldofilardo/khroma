import type { ActivationConfirmedBy } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';

async function collectSerialsToActivate(
  tx: TenantTransaction,
  record: { readonly serialNumber: string | null; readonly equipmentKitId: string | null; readonly parentItem: { readonly serialNumber: string | null } | null },
  consumerAccountId: string,
): Promise<string[]> {
  const direct = record.serialNumber?.trim() || record.parentItem?.serialNumber?.trim() || '';
  if (direct) return [direct];
  if (!record.equipmentKitId || typeof tx.contractItem?.findMany !== 'function') return [];
  const kitHardwares = await tx.contractItem.findMany({
    where: { equipmentKitId: record.equipmentKitId, consumerAccountId, deletedAt: null, serialNumber: { not: null } },
    select: { serialNumber: true },
  });
  return (Array.isArray(kitHardwares) ? kitHardwares : [])
    .map((hw) => hw.serialNumber?.trim() ?? '')
    .filter(Boolean);
}

/**
 * Libera os itens da conta que estavam AGUARDANDO_PAGAMENTO quando uma
 * cobrança é confirmada: vale para a 1ª licença (Etapa 4 do fluxo manual)
 * e para os ciclos seguintes — P5: nova licença em conta já quitada ativa
 * na próxima quitação. O `confirmedBy` da cobrança é gravado pelo chamador.
 */
export async function activateServicesForCharge(
  tx: TenantTransaction,
  charge: {
    readonly id: string;
    readonly organizationId: string;
    readonly consumerAccountId: string;
  },
  confirmedBy: ActivationConfirmedBy,
  confirmationReason?: string | null,
  actorUserId?: string | null,
): Promise<{ activatedCount: number; activatedIds: string[] }> {
  const billedIds = await resolveBilledContractItemIds(tx, charge.id);
  if (billedIds.length === 0) {
    return { activatedCount: 0, activatedIds: [] };
  }

  const foundRecords = await tx.contractItem.findMany({
    where: {
      id: { in: billedIds },
      consumerAccountId: charge.consumerAccountId,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_PAGAMENTO',
      deletedAt: null,
    },
    select: {
      id: true,
      serialNumber: true,
      equipmentKitId: true,
      parentItem: { select: { serialNumber: true } },
    },
  });
  const pendingRecords = Array.isArray(foundRecords) ? foundRecords : [];

  if (pendingRecords.length === 0) {
    return { activatedCount: 0, activatedIds: [] };
  }

  const now = new Date();
  const activatedIds: string[] = [];

  for (const record of pendingRecords) {
    await tx.contractItem.update({
      where: { id: record.id, organizationId: charge.organizationId },
      data: {
        activationStatus: 'ATIVO',
        paymentConfirmedAt: now,
        enabledAt: now,
        confirmedBy,
        confirmationReason: confirmationReason ?? null,
      },
    });

    const serialsToActivate = await collectSerialsToActivate(tx, record, charge.consumerAccountId);
    if (serialsToActivate.length > 0) {
      const serialFilter = serialsToActivate.length === 1 ? serialsToActivate[0] : { in: serialsToActivate };
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: serialFilter, assignedOrgId: charge.organizationId },
        data: { activationStatus: 'ATIVO' },
      });
    }

    await recordAudit(tx, actorUserId ?? null, charge.organizationId, {
      action: 'ACTIVATE_SERVICE_BY_PAYMENT',
      entityType: 'ContractItem',
      entityId: record.id,
      before: { activationStatus: 'AGUARDANDO_PAGAMENTO' },
      after: {
        activationStatus: 'ATIVO',
        confirmedBy,
        confirmationReason: confirmationReason ?? null,
        at: now,
      },
    });

    activatedIds.push(record.id);
  }

  await emitXeqmateSignalsForItems(tx, {
    contractItemIds: activatedIds,
    trigger: 'LICENSE_ACTIVATED',
    authorized: true,
    status: 'ACTIVE',
    reason: '1ª licença / ativação confirmada pelo SUPORTE.',
  });

  return { activatedCount: activatedIds.length, activatedIds };
}
