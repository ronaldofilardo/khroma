import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { lockOrReadCommercialTerms } from '@/modules/billing/server/integrator-account-terms-service';
import {
  archivePreviousActiveMargin,
  createActiveMarginForProduct,
} from '@/modules/billing/server/integrator-margin-upsert-persist';

type UpsertMarginInput = {
  readonly consumerAccountId: string;
  readonly productIds: readonly string[];
  readonly includeProducts: boolean;
  readonly marginPercent?: number;
  readonly onlyIfAlreadyLocked?: boolean;
};

type ParsedMarginFormInput = {
  readonly marginPercent?: number;
  readonly includeProducts: boolean;
};

/** Lê os campos opcionais de margem do FormData. */
export function parseOptionalMarginInput(formData: FormData): ParsedMarginFormInput {
  const rawPercent = formData.get('marginPercent');
  const includeProducts = formData.get('includeProductsInMargin') === 'true';

  if (rawPercent === null || String(rawPercent).trim() === '') {
    return { includeProducts };
  }
  const marginPercent = Number(String(rawPercent).replace(',', '.'));
  if (!Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent > 999.99) {
    throw new ValidationError('Percentual de margem inválido (informe entre 0% e 999,99%).');
  }
  return { marginPercent: Number(marginPercent.toFixed(2)), includeProducts };
}

/** Trava os termos na 1ª inserção e aplica a margem travada nos produtos elegíveis. */
export async function upsertActiveMarginForProducts(
  session: Session,
  input: UpsertMarginInput,
): Promise<number> {
  assertAuthorized(session, 'margin:create');
  assertAuthorized(session, 'margin:activate');

  return executeTenantTransaction(session, 'margin:activate', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!account) throw new NotFoundError('Conta de consumidor não encontrada.');

    if (input.onlyIfAlreadyLocked) {
      const existingDefault = await tx.integratorAccountMarginDefault.findUnique({
        where: { consumerAccountId: input.consumerAccountId },
        select: { id: true },
      });
      if (!existingDefault) return 0;
    }

    const terms = await lockOrReadCommercialTerms(tx, session, {
      consumerAccountId: input.consumerAccountId,
      requestedMarginPercent: input.marginPercent,
      requestedIncludeProducts: input.includeProducts,
    });

    const uniqueIds = Array.from(new Set(input.productIds.filter((id) => id.length > 0)));
    if (uniqueIds.length === 0) return 0;

    const products = await tx.product.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null },
      select: {
        id: true, code: true, isHardware: true, equipmentPrice: true, comodatoMonths: true,
        licensePrices: { orderBy: { validFrom: 'desc' }, select: { amount: true, validFrom: true, validTo: true } },
      },
    });
    const eligible = products.filter(
      (product) => !isCrmManagedServiceCode(product.code) && (!product.isHardware || terms.includeProducts),
    );
    const now = new Date();
    let updatedCount = 0;

    for (const product of eligible) {
      await archivePreviousActiveMargin(tx, session, input.consumerAccountId, product.id);
      if (terms.marginPercent <= 0) continue;
      await createActiveMarginForProduct(tx, session, input.consumerAccountId, product, terms.marginPercent, now);
      updatedCount += 1;
    }
    return updatedCount;
  });
}
