import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { updateContractItemInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';

/**
 * Edita informações cadastrais do item (descrição/local e número de série).
 * Valida unicidade de S/N se for hardware e estiver LIGADO.
 */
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
      where: { id: input.itemId, organizationId: session.organizationId },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true } },
        consumerAccount: { select: { id: true, name: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }

    const trimmedSn = input.serialNumber?.trim() || null;
    if (asset.product.isHardware) {
      if (!trimmedSn && asset.status === 'LIGADO') {
        throw new ValidationError('O Número de Série (S/N) é obrigatório para equipamentos físicos com licença ligada.', {
          serialNumber: ['Informe o Número de Série (S/N) do equipamento.'],
        });
      }

      if (trimmedSn) {
        const duplicateAsset = await tx.contractItem.findFirst({
          where: {
            serialNumber: trimmedSn,
            status: 'LIGADO',
            id: { not: asset.id },
          },
          include: {
            consumerAccount: { select: { name: true } },
            product: { select: { name: true } },
          },
        });
        if (duplicateAsset) {
          throw new ValidationError(
            `O Número de Série (S/N) "${trimmedSn}" já está ativo no cliente "${duplicateAsset.consumerAccount.name}" (${duplicateAsset.product.name}).`,
            { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
          );
        }
      }
    }

    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data: {
        description: input.description,
        serialNumber: trimmedSn,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: {
        description: asset.description,
        serialNumber: asset.serialNumber,
      },
      after: {
        description: updated.description,
        serialNumber: updated.serialNumber,
        productCode: asset.product.code,
      },
    });

    return updated;
  });
}
