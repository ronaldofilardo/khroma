import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getVigencyConflictError } from '@/modules/catalog/domain/catalog-rules';
import {
  createProductLinkInputSchema,
  endProductLinkInputSchema,
} from '@/modules/catalog/types';

// ---------------------------------------------------------------------------
// Vínculo produto × empresa (vigência)
// ---------------------------------------------------------------------------

/**
 * Vínculo produto × empresa em janelas de vigência (Sprint B, §6.1).
 * Uma nova janela fecha a anterior; nada é sobrescrito.
 */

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
      where: { productId: product.id, companyId: company.id, validTo: null },
      select: { id: true, validFrom: true, validTo: true },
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
          : { companyId: company.id, validFrom: openLink.validFrom, validTo: null },
      after: { productId: product.id, companyId: company.id, validFrom: input.validFrom },
    });

    return link;
  });
}

export async function endProductLink(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:link:manage');

  const parsed = endProductLinkInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para encerramento de vínculo.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:link:manage', async (tx) => {
    const existing = await tx.productCompanyLink.findUnique({
      where: { id: input.linkId },
      include: { product: true, company: true },
    });
    if (existing === null) {
      throw new NotFoundError('Vínculo não encontrado.');
    }
    if (existing.validTo !== null) {
      throw new ConflictError('Vínculo já encerrado.');
    }

    const terminationDate = input.validTo ?? new Date();
    if (terminationDate < existing.validFrom) {
      throw new ValidationError(
        'Data de encerramento não pode ser anterior ao início da vigência.',
      );
    }

    const updated = await tx.productCompanyLink.update({
      where: { id: existing.id },
      data: { validTo: terminationDate },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'END_PRODUCT_LINK',
      entityType: 'ProductCompanyLink',
      entityId: existing.id,
      before: { validTo: null },
      after: { validTo: terminationDate },
    });

    return updated;
  });
}
