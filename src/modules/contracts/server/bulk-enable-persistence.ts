import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { assertCanTransitionActivation } from '@/modules/billing/domain/activation-status-rules';
import type { BulkEnableCandidate } from '@/modules/contracts/domain/bulk-enable-rules';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { syncInventoryActivationStatus } from './contract-inventory-activation-sync';

type PersistedBulkCandidate = BulkEnableCandidate & {
  readonly productCode: string;
};

/** Carrega ativos da conta mapeados para avaliação de elegibilidade em lote. */
export async function loadAccountBulkCandidates(
  tx: TenantTransaction,
  consumerAccountId: string,
  organizationId: string,
  now: Date,
): Promise<readonly PersistedBulkCandidate[]> {
  const rows = await tx.contractItem.findMany({
    where: { consumerAccountId, organizationId, deletedAt: null },
    include: {
      product: {
        select: {
          id: true,
          code: true,
          isHardware: true,
          active: true,
          deletedAt: true,
          licensePrices: true,
        },
      },
    },
  });

  const account = typeof tx.consumerAccount?.findUnique === 'function'
    ? await tx.consumerAccount.findUnique({ where: { id: consumerAccountId }, select: { contractTermMonths: true } })
    : null;
  const termMonths = account?.contractTermMonths ?? 24;

  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    activationStatus: row.activationStatus,
    parentItemId: row.parentItemId,
    equipmentKitId: row.equipmentKitId,
    replacedByItemId: row.replacedByItemId,
    isSystemManaged: row.product?.code === CRM_APP_SERVICE_CODE,
    isHardware: row.isThirdPartyHardware || Boolean(row.product?.isHardware),
    productActive: row.isThirdPartyHardware || Boolean(row.product?.active && row.product.deletedAt === null),
    serialNumber: row.serialNumber,
    hasCurrentPrice: row.product ? findCurrentLicensePrice(row.product.licensePrices, now, termMonths) !== null : false,
    productCode: row.product?.code ?? 'TERCEIRO',
  }));
}

/** Aplica ativação e trilha de auditoria para cada candidato elegível na ordem correta. */
export async function applyBulkAssetEnable(
  tx: TenantTransaction,
  session: Session,
  eligible: readonly PersistedBulkCandidate[],
  now: Date,
): Promise<void> {
  for (const candidate of eligible) {
    assertCanTransitionActivation(candidate.activationStatus, 'AGUARDANDO_PAGAMENTO');

    await tx.contractItem.update({
      where: { id: candidate.id },
      data: {
        status: 'LIGADO',
        enabledAt: now,
        disabledAt: null,
        activationStatus: 'AGUARDANDO_PAGAMENTO',
      },
    });
    if (!candidate.parentItemId && candidate.serialNumber) {
      await syncInventoryActivationStatus(tx, session.organizationId, candidate.serialNumber, 'AGUARDANDO_PAGAMENTO');
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'ENABLE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: candidate.id,
      before: { status: candidate.status, activationStatus: candidate.activationStatus },
      after: {
        status: 'LIGADO',
        activationStatus: 'AGUARDANDO_PAGAMENTO',
        productCode: candidate.productCode,
        at: now,
        bulk: true,
      },
    });
  }
}
