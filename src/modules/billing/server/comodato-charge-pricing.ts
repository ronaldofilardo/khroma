import type { Prisma } from '@prisma/client';
import { toNumber } from '@/modules/billing/server/amount';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { resolveContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';

type ProductPricingRecord = {
  readonly equipmentPrice: Prisma.Decimal | null;
  readonly comodatoMonths: number | null;
  readonly licensePrices?: readonly {
    readonly termMonths?: number;
    readonly amount: Prisma.Decimal;
    readonly validFrom: Date;
    readonly validTo: Date | null;
  }[];
};

export type ResolvedComodatoPricing = {
  readonly unitPrice: number;
  readonly installmentsCount: number;
};

/**
 * Resolve o preço cheio unitário e o nº de parcelas do `ComodatoCharge` (B2B):
 * - Se o pedido estiver vinculado a uma conta de consumidor e houver `LicensePrice`
 *   para `account.contractTermMonths`, usa `parcela_base × contractTermMonths`.
 * - Caso contrário, usa fallback em `product.equipmentPrice` / `product.comodatoMonths`.
 */
export async function resolveComodatoChargePricing(
  tx: Prisma.TransactionClient,
  product: ProductPricingRecord,
  equipmentRequestId: string | null | undefined,
  now: Date,
): Promise<ResolvedComodatoPricing | null> {
  if (equipmentRequestId && typeof tx.equipmentRequest?.findUnique === 'function') {
    const req = await tx.equipmentRequest.findUnique({
      where: { id: equipmentRequestId },
      select: { consumerAccount: { select: { contractTermMonths: true } } },
    });
    const accountTerm = req?.consumerAccount?.contractTermMonths;
    if (accountTerm !== undefined && accountTerm !== null && product.licensePrices) {
      const termMonths = resolveContractTermMonths(accountTerm);
      const termPrice = findCurrentLicensePrice(product.licensePrices, now, termMonths);
      if (termPrice) {
        const monthlyBase = toNumber(termPrice.amount);
        return {
          unitPrice: Math.round(monthlyBase * termMonths * 100) / 100,
          installmentsCount: termMonths,
        };
      }
    }
  }

  if (product.equipmentPrice === null || product.equipmentPrice === undefined) {
    return null;
  }
  return {
    unitPrice: toNumber(product.equipmentPrice),
    installmentsCount: product.comodatoMonths ?? 1,
  };
}
