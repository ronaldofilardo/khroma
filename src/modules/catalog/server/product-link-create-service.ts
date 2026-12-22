import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getVigencyConflictError } from '@/modules/catalog/domain/catalog-vigency-rules';
import { createProductLinkInputSchema } from '@/modules/catalog/product-link-schemas';

/** Abre uma nova janela de vínculo produto × empresa e encerra a anterior. */
export async function createProductLink(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:link:manage');

  const parsed = createProductLinkInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para vínculo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:link:manage', async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
      select: { id: true, code: true, name: true },
    });
    if (product === null) throw new NotFoundError('Produto não encontrado.');

    const company = await tx.responsibleCompany.findFirst({
      where: { id: input.companyId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (company === null) throw new NotFoundError('Empresa responsável não encontrada.');

    const openLink = await tx.productCompanyLink.findFirst({
      where: { productId: product.id, validTo: null },
      select: { id: true, companyId: true, validFrom: true, validTo: true },
    });
    const conflict = getVigencyConflictError(
      input.validFrom,
      openLink === null ? null : { validFrom: openLink.validFrom, validTo: openLink.validTo },
    );
    if (conflict !== null) {
      throw new ValidationError(conflict, { validFrom: [conflict] });
    }

    if (openLink !== null) {
      await tx.productCompanyLink.update({
        where: { id: openLink.id },
        data: { validTo: input.validFrom },
      });
    }

    const link = await tx.productCompanyLink.create({
      data: {
        productId: product.id,
        companyId: company.id,
        repassAmount: input.repassAmount ?? 0,
        validFrom: input.validFrom,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'LINK_PRODUCT_COMPANY',
      entityType: 'ProductCompanyLink',
      entityId: link.id,
      before:
        openLink === null
          ? null
          : { companyId: openLink.companyId, validFrom: openLink.validFrom, validTo: null },
      after: { productId: product.id, companyId: company.id, validFrom: input.validFrom },
    });

    return link;
  });
}
