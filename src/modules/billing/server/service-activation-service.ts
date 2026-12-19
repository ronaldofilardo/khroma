import type { ActivationConfirmedBy } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';
import { evaluateRecordLocationGate } from './location-activation-guard';
import { collectSerialsToActivate } from './service-activation-serials';

async function applyItemActivation(
  tx: TenantTransaction,
  charge: { readonly id: string; readonly organizationId: string; readonly consumerAccountId: string },
  record: {
    readonly id: string; readonly serialNumber: string | null; readonly equipmentKitId: string | null;
    readonly activationStatus?: string | null; readonly latitude?: unknown; readonly longitude?: unknown;
    readonly installationPoint?: { readonly location?: { readonly latitude?: unknown; readonly longitude?: unknown } | null } | null;
    readonly parentItem?: { readonly serialNumber: string | null; readonly latitude?: unknown; readonly longitude?: unknown; readonly installationPoint?: { readonly location?: { readonly latitude?: unknown; readonly longitude?: unknown } | null } | null } | null;
  },
  params: { readonly confirmedBy: ActivationConfirmedBy; readonly confirmationReason?: string | null; readonly actorUserId?: string | null; readonly locationBypassReason?: string | null; readonly now: Date },
): Promise<'ACTIVATED' | 'PENDING_LOCATION'> {
  const gate = await evaluateRecordLocationGate(tx, record, charge.consumerAccountId, params.locationBypassReason);
  if (!gate.allowed) {
    await tx.contractItem.update({
      where: { id: record.id, organizationId: charge.organizationId },
      data: { activationStatus: 'AGUARDANDO_LOCALIZACAO', paymentConfirmedAt: params.now, confirmedBy: params.confirmedBy, confirmationReason: params.confirmationReason ?? null },
    });
    await recordAudit(tx, params.actorUserId ?? null, charge.organizationId, {
      action: 'HOLD_ACTIVATION_PENDING_LOCATION', entityType: 'ContractItem', entityId: record.id,
      before: { activationStatus: record.activationStatus ?? 'AGUARDANDO_PAGAMENTO' },
      after: { activationStatus: 'AGUARDANDO_LOCALIZACAO', confirmedBy: params.confirmedBy, at: params.now },
    });
    return 'PENDING_LOCATION';
  }
  await tx.contractItem.update({
    where: { id: record.id, organizationId: charge.organizationId },
    data: {
      activationStatus: 'ATIVO', paymentConfirmedAt: params.now, enabledAt: params.now, confirmedBy: params.confirmedBy,
      confirmationReason: params.confirmationReason ?? null,
      locationBypassReason: gate.viaBypass ? (params.locationBypassReason ?? null) : null,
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
  await recordAudit(tx, params.actorUserId ?? null, charge.organizationId, {
    action: 'ACTIVATE_SERVICE_BY_PAYMENT', entityType: 'ContractItem', entityId: record.id,
    before: { activationStatus: record.activationStatus ?? 'AGUARDANDO_PAGAMENTO' },
    after: { activationStatus: 'ATIVO', confirmedBy: params.confirmedBy, confirmationReason: params.confirmationReason ?? null, viaLocationBypass: gate.viaBypass, at: params.now },
  });
  return 'ACTIVATED';
}

/**
 * Libera os itens da conta em AGUARDANDO_PAGAMENTO ou AGUARDANDO_LOCALIZACAO
 * quando confirmados pelo SUPORTE. Itens sem âncora GPS (e sem bypass) ficam
 * retidos em AGUARDANDO_LOCALIZACAO sem emissão de sinal Xeqmate.
 */
export async function activateServicesForCharge(
  tx: TenantTransaction,
  charge: { readonly id: string; readonly organizationId: string; readonly consumerAccountId: string },
  confirmedBy: ActivationConfirmedBy,
  confirmationReason?: string | null,
  actorUserId?: string | null,
  locationBypassReason?: string | null,
): Promise<{ activatedCount: number; activatedIds: string[]; pendingLocationCount: number; pendingLocationIds: string[] }> {
  const billedIds = await resolveBilledContractItemIds(tx, charge.id);
  if (billedIds.length === 0) return { activatedCount: 0, activatedIds: [], pendingLocationCount: 0, pendingLocationIds: [] };
  const foundRecords = await tx.contractItem.findMany({
    where: {
      id: { in: billedIds }, consumerAccountId: charge.consumerAccountId, status: 'LIGADO',
      activationStatus: { in: ['AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO'] }, deletedAt: null,
    },
    select: {
      id: true, serialNumber: true, equipmentKitId: true, activationStatus: true, latitude: true, longitude: true,
      installationPoint: { select: { location: { select: { latitude: true, longitude: true } } } },
      parentItem: { select: { serialNumber: true, latitude: true, longitude: true, installationPoint: { select: { location: { select: { latitude: true, longitude: true } } } } } },
    },
  });
  const pendingRecords = Array.isArray(foundRecords) ? foundRecords : [];
  if (pendingRecords.length === 0) return { activatedCount: 0, activatedIds: [], pendingLocationCount: 0, pendingLocationIds: [] };
  const now = new Date();
  const activatedIds: string[] = [];
  const pendingLocationIds: string[] = [];
  for (const record of pendingRecords) {
    const outcome = await applyItemActivation(tx, charge, record, { confirmedBy, confirmationReason, actorUserId, locationBypassReason, now });
    if (outcome === 'ACTIVATED') activatedIds.push(record.id);
    else pendingLocationIds.push(record.id);
  }
  if (activatedIds.length > 0) {
    await emitXeqmateSignalsForItems(tx, {
      contractItemIds: activatedIds, trigger: 'LICENSE_ACTIVATED', authorized: true, status: 'ACTIVE',
      reason: '1ª licença / ativação confirmada pelo SUPORTE.',
    });
  }
  return { activatedCount: activatedIds.length, activatedIds, pendingLocationCount: pendingLocationIds.length, pendingLocationIds };
}
