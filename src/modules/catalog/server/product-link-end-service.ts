import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { endProductLinkInputSchema } from '@/modules/catalog/product-link-schemas';

/** Encerra um vínculo produto × empresa sem alterar o histórico anterior. */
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
