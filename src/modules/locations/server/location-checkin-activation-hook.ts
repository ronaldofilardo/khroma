import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { collectSerialsToActivate } from '@/modules/billing/server/service-activation-serials';
import { syncInventoriesActivationStatus } from '@/modules/contracts/server/contract-inventory-activation-sync';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

type CheckedInAssetRef = {
  readonly id: string;
  readonly equipmentKitId: string | null;
};

/**
 * Promove automaticamente itens já pagos que aguardavam apenas o check-in GPS
 * (`AGUARDANDO_LOCALIZACAO` → `ATIVO`), sincroniza inventário (incluindo
 * componentes de kit) e emite os sinais Xeqmate na mesma transação.
 */
export async function promotePendingLocationItemsOnCheckin(
  tx: TenantTransaction,
  params: {
    readonly session: Session;
    readonly consumerAccountId: string;
    readonly checkedInAssets: readonly CheckedInAssetRef[];
    readonly hasValidCoords: boolean;
    readonly now: Date;
  },
): Promise<string[]> {
  if (!params.hasValidCoords || typeof tx.contractItem?.findMany !== 'function') return [];
  const assetIds = params.checkedInAssets.map((asset) => asset.id);
  const kitIds = [...new Set(params.checkedInAssets.map((asset) => asset.equipmentKitId).filter((id): id is string => Boolean(id)))];
  if (assetIds.length === 0) return [];

  const pendingRecords = await tx.contractItem.findMany({
    where: {
      consumerAccountId: params.consumerAccountId,
      organizationId: params.session.organizationId,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_LOCALIZACAO',
      deletedAt: null,
      OR: [
        { id: { in: assetIds } },
        { parentItemId: { in: assetIds } },
        ...(kitIds.length > 0 ? [{ equipmentKitId: { in: kitIds } }] : []),
      ],
    },
    select: {
      id: true,
      serialNumber: true,
      equipmentKitId: true,
      parentItem: { select: { serialNumber: true } },
    },
  });
  if (!Array.isArray(pendingRecords) || pendingRecords.length === 0) return [];

  const promotedIds: string[] = [];
  for (const record of pendingRecords) {
    await tx.contractItem.update({
      where: { id: record.id, organizationId: params.session.organizationId },
      data: { activationStatus: 'ATIVO', enabledAt: params.now },
    });
    const serials = await collectSerialsToActivate(tx, record, params.consumerAccountId);
    await syncInventoriesActivationStatus(tx, params.session.organizationId, serials, 'ATIVO');
    await recordAudit(tx, params.session.userId, params.session.organizationId, {
      action: 'ACTIVATE_SERVICE_BY_LOCATION_CHECKIN',
      entityType: 'ContractItem',
      entityId: record.id,
      before: { activationStatus: 'AGUARDANDO_LOCALIZACAO' },
      after: { activationStatus: 'ATIVO', at: params.now },
    });
    promotedIds.push(record.id);
  }

  await emitXeqmateSignalsForItems(tx, {
    contractItemIds: promotedIds,
    trigger: 'LICENSE_ACTIVATED',
    authorized: true,
    status: 'ACTIVE',
    reason: 'Ativação concluída após check-in GPS.',
  });
  return promotedIds;
}
