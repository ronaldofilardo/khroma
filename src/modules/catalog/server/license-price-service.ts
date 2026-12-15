import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getVigencyConflictError } from '@/modules/catalog/domain/catalog-vigency-rules';
import { createLicensePriceInputSchema } from '@/modules/catalog/license-price-schemas';

/**
 * Preço de licença por produto (1:1) em janelas de vigência (Sprint B, §6.1).
 * Nada é sobrescrito: uma nova janela fecha a anterior e o histórico é auditado.
 */

export async function createLicensePrice(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:license-price:manage');

  const parsed = createLicensePriceInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para preço de licença.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:license-price:manage', async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
      select: { id: true, code: true, name: true },
    });
    if (product === null) throw new NotFoundError('Produto não encontrado.');

    const openPrice = await tx.licensePrice.findFirst({
      where: { productId: product.id, termMonths: input.termMonths, validTo: null },
      select: { id: true, amount: true, validFrom: true, validTo: true },
    });
    const conflict = getVigencyConflictError(
      input.validFrom,
      openPrice === null ? null : { validFrom: openPrice.validFrom, validTo: openPrice.validTo },
    );
    if (conflict !== null) {
      throw new ValidationError(conflict, { validFrom: [conflict] });
    }

    if (openPrice !== null) {
      await tx.licensePrice.update({
        where: { id: openPrice.id },
        data: { validTo: input.validFrom },
      });
    }

    const price = await tx.licensePrice.create({
      data: {
        productId: product.id,
        termMonths: input.termMonths,
        amount: input.amount,
        validFrom: input.validFrom,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_LICENSE_PRICE',
      entityType: 'LicensePrice',
      entityId: price.id,
      before:
        openPrice === null
          ? null
          : {
              amount: Number(openPrice.amount),
              validFrom: openPrice.validFrom,
              validTo: null,
            },
      after: {
        productId: product.id,
        productCode: product.code,
        amount: input.amount,
        validFrom: input.validFrom,
      },
    });

    return price;
  });
}
