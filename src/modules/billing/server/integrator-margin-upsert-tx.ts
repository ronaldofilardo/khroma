import { NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { lockOrReadCommercialTerms } from '@/modules/billing/server/integrator-account-terms-service';
import {
  archivePreviousActiveMargin,
  createActiveMarginForProduct,
} from '@/modules/billing/server/integrator-margin-upsert-persist';

export type UpsertMarginInput = {
  readonly consumerAccountId: string;
  readonly productIds: readonly string[];
  readonly includeProducts: boolean;
  readonly marginPercent?: number;
  readonly onlyIfAlreadyLocked?: boolean;
};

/** Executa o travamento comercial e upsert das margens dentro de uma transação existente. */
export async function upsertActiveMarginForProductsInTx(
  tx: TenantTransaction,
  session: Session,
  input: UpsertMarginInput,
): Promise<number> {
  const account = await tx.consumerAccount.findFirst({
    where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
    select: { id: true, contractTermMonths: true },
  });
  if (!account) throw new NotFoundError('Conta de consumidor não encontrada.');

  let effectiveIncludeProducts = input.includeProducts;
  if (input.onlyIfAlreadyLocked) {
    const existingDefault = await tx.integratorAccountMarginDefault.findUnique({
      where: { consumerAccountId: input.consumerAccountId },
      select: { id: true, includeProductsInMargin: true },
    });
    if (!existingDefault) return 0;
    effectiveIncludeProducts = existingDefault.includeProductsInMargin;
  }

  const terms = await lockOrReadCommercialTerms(tx, session, {
    consumerAccountId: input.consumerAccountId,
    requestedMarginPercent: input.marginPercent,
    requestedIncludeProducts: effectiveIncludeProducts,
  });

  const uniqueIds = Array.from(new Set(input.productIds.filter((id) => id.length > 0)));
  if (uniqueIds.length === 0) return 0;

  const products = await tx.product.findMany({
    where: { id: { in: uniqueIds }, deletedAt: null },
    select: {
      id: true,
      code: true,
      isHardware: true,
      equipmentPrice: true,
      comodatoMonths: true,
      licensePrices: {
        orderBy: { validFrom: 'desc' },
        select: { termMonths: true, amount: true, validFrom: true, validTo: true },
      },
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
    await createActiveMarginForProduct(
      tx,
      session,
      input.consumerAccountId,
      product,
      terms.marginPercent,
      now,
      account.contractTermMonths ?? 24,
    );
    updatedCount += 1;
  }
  return updatedCount;
}
