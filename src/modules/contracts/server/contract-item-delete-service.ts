import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  CRM_APP_SERVICE_CODE,
  lockConsumerAccount,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { deleteContractItemInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { releaseInventoryToConsigned } from './contract-inventory-sync';
import { unlockCommercialTermsIfAccountEmpty } from '@/modules/billing/server/integrator-account-terms-service';
import { reconcileOpenRequestsOnAssetRemoval } from './contract-item-request-guard';

async function archiveEmptyKitIfNeeded(
  tx: TenantTransaction,
  session: Session,
  equipmentKitId: string | null,
  now: Date,
): Promise<void> {
  if (!equipmentKitId || typeof tx.equipmentKit?.updateMany !== 'function') return;
  const remaining = await tx.contractItem.count({
    where: { equipmentKitId, organizationId: session.organizationId, deletedAt: null },
  });
  if (remaining > 0) return;
  await tx.equipmentKit.updateMany({
    where: { id: equipmentKitId, organizationId: session.organizationId, deletedAt: null },
    data: { deletedAt: now },
  });
}

/** Desvincula logicamente (soft delete) um ativo e devolve S/N ao estoque consignado. */
export async function deleteContractItem(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = deleteContractItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para remoção do ativo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId, deletedAt: null },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        childServices: {
          where: { deletedAt: null },
          select: { id: true, description: true, productId: true, status: true, activationStatus: true },
        },
        replacedFromItem: { select: { id: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    await lockConsumerAccount(tx, asset.consumerAccountId);
    if (asset.product?.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null || asset.replacedFromItem !== null) {
      throw new ConflictError('O equipamento possui histórico de substituição e não pode ser removido.');
    }
    const isBlockedStatus = (val: string | null | undefined) => val === 'AGUARDANDO_PAGAMENTO' || val === 'ATIVO';
    if (isBlockedStatus(asset.activationStatus) || asset.childServices.some((child) => isBlockedStatus(child.activationStatus))) {
      throw new ConflictError('Não é possível remover um ativo com licença ativa ou aguardando pagamento.');
    }

    const now = new Date();
    await reconcileOpenRequestsOnAssetRemoval(tx, {
      contractItemId: asset.id, organizationId: session.organizationId, userId: session.userId,
      now, cancelReason: 'Cancelado automaticamente após remoção do ativo.', actionLabel: 'remover',
    });
    if (asset.childServices.length > 0) {
      await tx.contractItem.updateMany({
        where: { parentItemId: asset.id, deletedAt: null },
        data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now, deletedAt: now, updatedBy: session.userId },
      });
    }
    await tx.contractItem.update({
      where: { id: asset.id },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: now, deletedAt: now, updatedBy: session.userId },
    });
    if (asset.serialNumber) {
      await releaseInventoryToConsigned(tx, { serialNumber: asset.serialNumber, organizationId: session.organizationId, consumerAccountId: asset.consumerAccountId });
    }
    await archiveEmptyKitIfNeeded(tx, session, asset.equipmentKitId, now);
    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId, now);
    await unlockCommercialTermsIfAccountEmpty(tx, session, asset.consumerAccountId);
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'DELETE_CONTRACT_ASSET', entityType: 'ContractItem', entityId: asset.id,
      before: {
        consumerAccountId: asset.consumerAccountId, consumerAccountName: asset.consumerAccount.name,
        productId: asset.productId, productCode: asset.product?.code ?? 'TERCEIRO',
        description: asset.description, serialNumber: asset.serialNumber,
        status: asset.status, childServicesCount: asset.childServices.length,
      },
      after: { deleted: true, deletedAt: now },
    });
    return { id: asset.id, removedChildCount: asset.childServices.length };
  });
}
