import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { recordAudit } from '@/server/audit';
import type { CompanyProductLinkInput } from './company-product-link-input';
import { attachCompanyProductLink } from './company-product-attach-service';
import { createInlineProductForCompany } from './company-inline-product-service';

/** Encerra a vigência do vínculo aberto entre produto e empresa. */
export async function unlinkCompanyProduct(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  unlinkProductId: string,
): Promise<void> {
  const openLink = await tx.productCompanyLink.findFirst({
    where: { productId: unlinkProductId, companyId, validTo: null },
  });
  if (openLink === null) return;

  const now = new Date();
  await tx.productCompanyLink.update({
    where: { id: openLink.id },
    data: { validTo: now },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'END_PRODUCT_LINK',
    entityType: 'ProductCompanyLink',
    entityId: openLink.id,
    before: { validTo: null },
    after: { validTo: now },
  });
}

/** Produto inline ou vínculo com produto existente, conforme o formulário. */
export async function linkCompanyProducts(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  input: CompanyProductLinkInput,
): Promise<void> {
  if (input.createNewProduct) {
    await createInlineProductForCompany(tx, session, companyId, input);
    return;
  }
  if (input.productId) {
    await attachCompanyProductLink(tx, session, companyId, input);
  }
}
