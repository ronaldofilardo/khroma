import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { emitXeqmateSignalsForItems } from './xeqmate-signal-emitter';

/**
 * Desliga contratos, serviços filhos vinculados e CRM básico órfão ao devolver
 * equipamentos (pai e componentes de kit), mantendo UPDATE-only compatível com RLS.
 */
export async function cleanupReturnedContractItems(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  serialNumbers: readonly string[],
  now: Date,
): Promise<void> {
  if (serialNumbers.length === 0) return;

  const foundParents =
    typeof tx.contractItem?.findMany === 'function'
      ? await tx.contractItem.findMany({
          where: { consumerAccountId, serialNumber: { in: [...serialNumbers] }, deletedAt: null },
          select: { id: true, organizationId: true },
        })
      : [];
  const parents = Array.isArray(foundParents) ? foundParents : [];
  const parentIds = parents.map((parent) => parent.id);
  const integratorOrgId = parents[0]?.organizationId ?? session.organizationId;

  await tx.contractItem.updateMany({
    where:
      parentIds.length > 0
        ? { id: { in: parentIds } }
        : { consumerAccountId, serialNumber: { in: [...serialNumbers] }, deletedAt: null },
    data: {
      status: 'DESLIGADO',
      activationStatus: 'DESATIVADO',
      disabledAt: now,
      serialNumber: null,
    },
  });

  if (parentIds.length > 0) {
    await tx.contractItem.updateMany({
      where: { parentItemId: { in: parentIds }, deletedAt: null, status: 'LIGADO' },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
    });
    await emitXeqmateSignalsForItems(tx, { contractItemIds: parentIds, trigger: 'MANUALLY_DISABLED', authorized: false, status: 'HARDWARE_INACTIVE', reason: 'Equipamento devolvido/recolhido do cliente.' });
  }

  await disableOrphanCrmIfEmpty(tx, consumerAccountId, now);

  if (typeof tx.auditLog?.create === 'function') {
    await recordAudit(tx, session.userId, integratorOrgId, {
      action: 'CLEANUP_RETURNED_CONTRACT_ITEMS',
      entityType: 'ConsumerAccount',
      entityId: consumerAccountId,
      after: { serialNumbers: [...serialNumbers], disabledParentIds: parentIds, at: now },
    });
  }
}

async function disableOrphanCrmIfEmpty(
  tx: TenantTransaction,
  consumerAccountId: string,
  now: Date,
): Promise<void> {
  if (typeof tx.contractItem?.findFirst !== 'function') return;
  const remainingEligible = await tx.contractItem.findFirst({
    where: {
      consumerAccountId,
      deletedAt: null,
      status: 'LIGADO',
      product: {
        is: {
          active: true,
          deletedAt: null,
          code: { not: CRM_APP_SERVICE_CODE },
          NOT: { isHardware: true, hasComodato: false },
        },
      },
    },
    select: { id: true },
  });
  if (remainingEligible !== null) return;

  await tx.contractItem.updateMany({
    where: {
      consumerAccountId,
      deletedAt: null,
      status: 'LIGADO',
      product: { is: { code: CRM_APP_SERVICE_CODE } },
    },
    data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now },
  });
}
