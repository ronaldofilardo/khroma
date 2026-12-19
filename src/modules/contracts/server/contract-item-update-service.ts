import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { updateContractItemInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { swapAssetSerialInventory } from './contract-item-serial-swap';
import { syncInventoryActivationStatus } from './contract-inventory-activation-sync';
import { reconcileOpenRequestsOnAssetRemoval } from './contract-item-request-guard';
import { clearItemLocationOnSwap } from '@/modules/locations/server/location-reset-service';

type EditableAsset = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly status: string;
  readonly activationStatus: string;
  readonly isThirdPartyHardware: boolean;
  readonly replacedByItemId: string | null;
  readonly product: { readonly id: string; readonly code: string; readonly name: string; readonly isHardware: boolean } | null;
};

async function syncUpdatedSerial(
  tx: TenantTransaction,
  asset: EditableAsset,
  trimmedSn: string | null,
  session: Session,
): Promise<string | null> {
  if (asset.isThirdPartyHardware) {
    if (!trimmedSn && asset.status === 'LIGADO') {
      throw new ValidationError('O Número de Série (S/N) é obrigatório para equipamentos próprios ativos.', {
        serialNumber: ['Informe o Número de Série (S/N) do equipamento.'],
      });
    }
    return trimmedSn;
  }
  if (!asset.product?.isHardware) return null;
  if (trimmedSn !== asset.serialNumber) {
    if (asset.serialNumber === null && trimmedSn !== null) {
      await reconcileOpenRequestsOnAssetRemoval(tx, {
        contractItemId: asset.id, organizationId: session.organizationId, userId: session.userId,
        now: new Date(), cancelReason: 'Cancelado automaticamente após vínculo manual de S/N na edição.', actionLabel: 'vincular S/N a',
      });
    }
    await swapAssetSerialInventory(tx, { ...asset, product: asset.product }, trimmedSn, session.organizationId);
    if (asset.serialNumber !== null) {
      await clearItemLocationOnSwap(tx, {
        contractItemId: asset.id, organizationId: session.organizationId,
        actorUserId: session.userId, reason: 'Troca de número de série (S/N) na edição.',
      });
    }
    if (trimmedSn && asset.activationStatus === 'ATIVO') {
      await syncInventoryActivationStatus(tx, session.organizationId, trimmedSn, 'ATIVO');
    }
  }
  return trimmedSn;
}

export async function updateContractItem(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = updateContractItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para edição do ativo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId, deletedAt: null },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true } },
        consumerAccount: { select: { id: true, name: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product?.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null) {
      throw new ConflictError('Um equipamento já substituído não pode ser editado.');
    }

    const nextSerial = await syncUpdatedSerial(tx, asset, input.serialNumber?.trim() || null, session);
    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data: { description: input.description, serialNumber: nextSerial },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_CONTRACT_ASSET', entityType: 'ContractItem', entityId: asset.id,
      before: { description: asset.description, serialNumber: asset.serialNumber },
      after: { description: updated.description, serialNumber: updated.serialNumber, productCode: asset.product?.code ?? 'TERCEIRO' },
    });

    return updated;
  });
}
