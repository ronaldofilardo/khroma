import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import {
  CRM_APP_SERVICE_CODE,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { deleteContractItemInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';

/**
 * Remove/desvincula definitivamente um equipamento ou serviço de um consumidor.
 * Se o item possuir serviços acoplados (childServices), remove-os em cascata.
 */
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
      where: { id: input.itemId, organizationId: session.organizationId },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        childServices: {
          select: { id: true, description: true, productId: true },
        },
        replacedFromItem: { select: { id: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null || asset.replacedFromItem !== null) {
      throw new ConflictError('O equipamento possui histórico de substituição e não pode ser removido.');
    }

    // Remove serviços filhos acoplados primeiro se houver
    if (asset.childServices.length > 0) {
      await tx.contractItem.deleteMany({
        where: { parentItemId: asset.id },
      });
    }

    // Remove o ativo principal
    await tx.contractItem.delete({
      where: { id: asset.id },
    });

    // Se o ativo excluído era um equipamento com número de série, devolve para o estoque consignado do integrador
    if (asset.serialNumber && tx.equipmentInventory) {
      await tx.equipmentInventory.updateMany({
        where: {
          serialNumber: asset.serialNumber,
          assignedOrgId: session.organizationId,
        },
        data: {
          status: 'CONSIGNADO_INTEGRADOR',
          currentConsumerAccountId: null,
          installedAt: null,
        },
      });
    }

    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'DELETE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: {
        consumerAccountId: asset.consumerAccountId,
        consumerAccountName: asset.consumerAccount.name,
        productId: asset.productId,
        productCode: asset.product.code,
        description: asset.description,
        serialNumber: asset.serialNumber,
        status: asset.status,
        childServicesCount: asset.childServices.length,
      },
      after: {
        deleted: true,
      },
    });

    return { id: asset.id, removedChildCount: asset.childServices.length };
  });
}
