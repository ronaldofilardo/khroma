import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { recordAudit } from '@/server/audit';
import { replacePreviousCompanyLink } from './company-link-replacement-service';

/**
 * Vincula um produto existente à empresa responsável, auditando o vínculo e,
 * quando informada, gravando a parcelo Fornecedor vigente do repasse.
 */
export async function attachCompanyProductLink(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  input: {
    productId?: string;
    repassAmount?: number;
    supplierShareAmount?: number;
    confirmReplacement?: boolean;
  },
) {
  if (!input.productId) return;

  await replacePreviousCompanyLink(
    tx,
    session,
    input.productId,
    companyId,
    input.confirmReplacement,
  );

  const now = new Date();
  const link = await tx.productCompanyLink.create({
    data: {
      productId: input.productId,
      companyId,
      repassAmount: input.repassAmount ?? 0,
      validFrom: now,
    },
  });

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'LINK_PRODUCT_COMPANY_ON_CREATE',
    entityType: 'ProductCompanyLink',
    entityId: link.id,
    after: { productId: input.productId, companyId, repassAmount: input.repassAmount ?? 0 },
  });

  if (input.supplierShareAmount !== undefined && input.supplierShareAmount > 0) {
    const currentPrice = await tx.licensePrice.findFirst({
      where: { productId: input.productId, termMonths: 24, validTo: null },
      orderBy: { validFrom: 'desc' },
    });
    const priceAmount = currentPrice ? Number(currentPrice.amount) : 0;
    const effectivePercent =
      priceAmount > 0
        ? Math.min(100, Math.round((input.supplierShareAmount / priceAmount) * 10000) / 100)
        : 0;

    const openSupplierRule = await tx.productParticipation.findFirst({
      where: { productId: input.productId, actor: 'FORNECEDOR', validTo: null },
      orderBy: { validFrom: 'desc' },
    });

    if (openSupplierRule !== null) {
      await tx.productParticipation.update({
        where: { id: openSupplierRule.id },
        data: {
          shareAmount: input.supplierShareAmount,
          sharePercent: effectivePercent,
          status: 'APROVADA',
        },
      });
    } else {
      await tx.productParticipation.create({
        data: {
          productId: input.productId,
          actor: 'FORNECEDOR',
          role: 'Fornecedor responsável',
          shareAmount: input.supplierShareAmount,
          sharePercent: effectivePercent,
          status: 'APROVADA',
          validFrom: now,
        },
      });
    }
  }
}
