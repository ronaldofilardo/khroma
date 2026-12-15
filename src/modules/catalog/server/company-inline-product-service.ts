import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { CompanyProductLinkInput } from './company-product-link-input';
import { createActorRepasses } from './company-actor-repass-service';

/** Cria o produto inline e o vincula à empresa, com repasses e auditoria. */
export async function createInlineProductForCompany(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  input: CompanyProductLinkInput,
): Promise<void> {
  if (!input.productCode || !input.productName) {
    throw new ValidationError('Código e nome do produto são obrigatórios para novo produto.', {
      productCode: !input.productCode ? ['Código do produto é obrigatório.'] : [],
      productName: !input.productName ? ['Nome do produto é obrigatório.'] : [],
    });
  }

  const existingProd = await tx.product.findUnique({
    where: { code: input.productCode.toUpperCase() },
    select: { id: true },
  });
  if (existingProd !== null) {
    throw new ConflictError('Código de produto já cadastrado.');
  }

  const product = await tx.product.create({
    data: {
      code: input.productCode.toUpperCase(),
      name: input.productName,
      description: input.productDescription ?? null,
      isHardware: input.isHardware ?? false,
      hasComodato: input.hasComodato ?? false,
      comodatoMonths: input.comodatoMonths ?? null,
    },
  });

  const now = new Date();
  if (input.priceAmount !== undefined && input.priceAmount > 0) {
    await tx.licensePrice.create({
      data: { productId: product.id, termMonths: 24, amount: input.priceAmount, validFrom: now },
    });
  }

  const link = await tx.productCompanyLink.create({
    data: {
      productId: product.id,
      companyId,
      repassAmount: input.repassAmount ?? 0,
      validFrom: now,
    },
  });

  await createActorRepasses(tx, product.id, input.priceAmount ?? 0, now, input);

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_PRODUCT_WITH_COMPANY',
    entityType: 'Product',
    entityId: product.id,
    after: {
      code: product.code,
      name: product.name,
      companyId,
      linkId: link.id,
      repassAmount: input.repassAmount ?? 0,
    },
  });
}
