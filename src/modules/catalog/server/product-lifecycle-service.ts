import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import {
  archiveProductInputSchema,
  toggleProductActiveInputSchema,
} from '@/modules/catalog/product-lifecycle-schemas';

/** Ativa ou inativa um produto/serviço do catálogo (exclusivo SUPORTE). */
export async function setProductActive(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = toggleProductActiveInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para alterar situação do produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
    });
    if (existing === null) throw new NotFoundError('Produto não encontrado.');

    if (existing.code === CRM_APP_SERVICE_CODE && !input.active) {
      throw new ValidationError('A licença básica do CRM não pode ser inativada.');
    }

    const updated = await tx.product.update({
      where: { id: existing.id },
      data: { active: input.active, updatedBy: session.userId },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: input.active ? 'ACTIVATE_PRODUCT' : 'DEACTIVATE_PRODUCT',
      entityType: 'Product',
      entityId: updated.id,
      before: { code: existing.code, active: existing.active },
      after: { code: updated.code, active: updated.active },
    });

    return updated;
  });
}

/** Exclui logicamente (soft delete) um produto/serviço sem vínculos ativos (R-33). */
export async function archiveProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = archiveProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para exclusão do produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
    });
    if (existing === null) throw new NotFoundError('Produto não encontrado.');

    if (existing.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM não pode ser excluída.');
    }
    if (input.confirmCode.toUpperCase() !== existing.code.toUpperCase()) {
      throw new ValidationError('O código digitado não corresponde ao código do produto.', {
        confirmCode: [`Digite exatamente "${existing.code}" para confirmar.`],
      });
    }

    const [activeContracts, activeInventory, openBatches, openRequests] = await Promise.all([
      tx.contractItem.count({ where: { productId: existing.id, deletedAt: null } }),
      tx.equipmentInventory.count({ where: { productId: existing.id, status: { not: 'BAIXADO' } } }),
      tx.equipmentBatch.count({ where: { productId: existing.id, status: { in: ['ABERTO', 'EM_RECEBIMENTO'] } } }),
      tx.equipmentRequest.count({
        where: {
          status: { in: ['PENDENTE', 'ENCAMINHADO_SUPORTE'] },
          OR: [{ productId: existing.id }, { kitCameraProductId: existing.id }],
        },
      }),
    ]);

    if (activeContracts > 0 || activeInventory > 0 || openBatches > 0 || openRequests > 0) {
      throw new ConflictError(
        'Este produto possui vínculos ativos (clientes, estoque, lotes ou pedidos em aberto) e não pode ser deletado. Utilize a opção Inativar.',
      );
    }

    const now = new Date();
    const archived = await tx.product.update({
      where: { id: existing.id },
      data: { active: false, deletedAt: now, updatedBy: session.userId },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'ARCHIVE_PRODUCT',
      entityType: 'Product',
      entityId: archived.id,
      before: { code: existing.code, name: existing.name, active: existing.active },
      after: { code: archived.code, active: false, deletedAt: now },
    });

    return archived;
  });
}
