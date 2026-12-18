import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope-guard';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { isKhromaTrackedHardware, markInventoryInstalled } from './contract-inventory-sync';
import { reconcileOpenRequestsOnAssetRemoval } from './contract-item-request-guard';

/**
 * Associa um S/N do estoque consignado a um ativo que aguarda remessa.
 * Baixa o equipamento do estoque na mesma transação e registra auditoria.
 */
export async function assignHardwareSerialToItem(
  session: Session,
  input: { readonly itemId: string; readonly serialNumber: string },
) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const trimmed = input.serialNumber.trim();
  if (trimmed.length === 0) {
    throw new ValidationError('Selecione um número de série do estoque consignado.', {
      serialNumber: ['Informe o número de série.'],
    });
  }

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId, deletedAt: null },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true } },
        consumerAccount: { select: { id: true, name: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.isThirdPartyHardware || !asset.product?.isHardware) {
      throw new ValidationError('Apenas equipamentos homologados Khroma aceitam vínculo de S/N do estoque.');
    }
    if (asset.replacedByItemId !== null) {
      throw new ConflictError('Um equipamento já substituído não pode receber número de série.');
    }
    if (asset.serialNumber !== null) {
      throw new ConflictError('Este ativo já possui número de série vinculado.');
    }

    const now = new Date();
    await reconcileOpenRequestsOnAssetRemoval(tx, {
      contractItemId: asset.id,
      organizationId: session.organizationId,
      userId: session.userId,
      now,
      cancelReason: 'Cancelado automaticamente após vínculo manual de S/N do estoque.',
      actionLabel: 'vincular S/N a',
    });
    await assertHardwareSerialAvailable(tx, asset.product, trimmed, session.organizationId, asset.id);
    await markInventoryInstalled(tx, {
      serialNumber: trimmed,
      organizationId: session.organizationId,
      consumerAccountId: asset.consumerAccountId,
      tracked: isKhromaTrackedHardware(asset.product),
      now,
    });

    const updated = await tx.contractItem.updateMany({
      where: { id: asset.id, serialNumber: null },
      data: { serialNumber: trimmed },
    });
    if (updated.count !== 1) {
      throw new ConflictError('Este ativo já possui número de série vinculado.');
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'ASSIGN_HARDWARE_SERIAL',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: { serialNumber: null },
      after: { serialNumber: trimmed, productCode: asset.product.code },
    });

    return { id: asset.id, serialNumber: trimmed };
  });
}
