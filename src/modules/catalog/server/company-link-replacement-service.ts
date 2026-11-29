import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';

/**
 * Encerra a vigência do vínculo aberto do produto antes de vincular outra
 * empresa; exige confirmação quando o fornecedor vigente é diferente.
 */
export async function replacePreviousCompanyLink(
  tx: TenantTransaction,
  session: Session,
  productId: string,
  newCompanyId: string,
  confirmReplacement?: boolean,
) {
  const existingLink = await tx.productCompanyLink.findFirst({
    where: { productId, validTo: null },
    include: { company: { select: { name: true } }, product: { select: { name: true } } },
    orderBy: { validFrom: 'desc' },
  });

  if (existingLink === null) return;

  if (existingLink.companyId === newCompanyId) {
    const now = new Date();
    await tx.productCompanyLink.update({
      where: { id: existingLink.id },
      data: { validTo: now },
    });
    return;
  }

  if (!confirmReplacement) {
    throw new ValidationError(
      `O produto ${existingLink.product.name} já possui a empresa ${existingLink.company.name} como fornecedora vigente. Confirme a substituição e encerramento da vigência anterior para prosseguir.`,
      { confirmReplacement: ['Confirmação de substituição do fornecedor anterior é obrigatória.'] },
    );
  }

  const now = new Date();
  await tx.productCompanyLink.update({
    where: { id: existingLink.id },
    data: { validTo: now },
  });

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'END_PRODUCT_LINK_REPLACEMENT',
    entityType: 'ProductCompanyLink',
    entityId: existingLink.id,
    before: { companyId: existingLink.companyId, validTo: null },
    after: { validTo: now, replacedByCompanyId: newCompanyId },
  });
}
