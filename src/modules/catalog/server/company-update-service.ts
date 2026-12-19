import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { updateCompanyInputSchema } from '@/modules/catalog/company-schemas';
import { linkCompanyProducts, unlinkCompanyProduct } from './company-link-service';

/** Empresas responsáveis (Fornecedor) — atualização e vínculos (Sprint B, §6.1). */
export async function updateCompany(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:company:manage');

  const parsed = updateCompanyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para atualizar empresa responsável.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:company:manage', async (tx) => {
    const existing = await tx.responsibleCompany.findFirst({
      where: { id: input.companyId, deletedAt: null },
    });
    if (existing === null) {
      throw new NotFoundError('Empresa responsável não encontrada.');
    }

    const updated = await tx.responsibleCompany.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        active: input.active !== undefined ? input.active : existing.active,
      },
    });

    if (input.unlinkProductId) {
      await unlinkCompanyProduct(tx, session, existing.id, input.unlinkProductId);
    }

    await linkCompanyProducts(tx, session, existing.id, input);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_COMPANY',
      entityType: 'ResponsibleCompany',
      entityId: updated.id,
      before: { name: existing.name, active: existing.active },
      after: { name: updated.name, active: updated.active },
    });

    return updated;
  });
}
