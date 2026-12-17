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

type ResolvedComodatoPricing = {
  readonly unitPrice: number;
  readonly installmentsCount: number;
};

async function resolveAccountTermMonths(
  tx: Prisma.TransactionClient,
  equipmentRequestId: string | null | undefined,
  consumerAccountId: string | null | undefined,
): Promise<number | null> {
  if (consumerAccountId && typeof tx.consumerAccount?.findUnique === 'function') {
    const acc = await tx.consumerAccount.findUnique({
      where: { id: consumerAccountId },
      select: { contractTermMonths: true },
    });
    if (acc?.contractTermMonths !== undefined && acc.contractTermMonths !== null) {
      return acc.contractTermMonths;
    }
  }
  if (equipmentRequestId && typeof tx.equipmentRequest?.findUnique === 'function') {
    const req = await tx.equipmentRequest.findUnique({
      where: { id: equipmentRequestId },
      select: { consumerAccount: { select: { contractTermMonths: true } } },
    });
    return req?.consumerAccount?.contractTermMonths ?? null;
  }
  return null;
}

/**
 * Resolve o preço cheio unitário e o nº de parcelas do `ComodatoCharge` (B2B):
 * - Se a conta (direta ou via pedido) possuir `contractTermMonths` e houver `LicensePrice`
 *   correspondente, usa `parcela_base × contractTermMonths`.
 * - Caso contrário, usa fallback em `product.equipmentPrice` / `product.comodatoMonths`.
 */
export async function resolveComodatoChargePricing(
  tx: Prisma.TransactionClient,
  product: ProductPricingRecord,
  equipmentRequestId: string | null | undefined,
  now: Date,
  consumerAccountId?: string | null,
): Promise<ResolvedComodatoPricing | null> {
  const accountTerm = await resolveAccountTermMonths(tx, equipmentRequestId, consumerAccountId);
  if (accountTerm !== null && product.licensePrices) {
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

  if (product.equipmentPrice === null || product.equipmentPrice === undefined) {
    if (!product.licensePrices) return null;
    const defaultTerm = resolveContractTermMonths(product.comodatoMonths ?? 24);
    const fallbackPrice = findCurrentLicensePrice(product.licensePrices, now, defaultTerm);
    if (!fallbackPrice) return null;
    const monthlyBase = toNumber(fallbackPrice.amount);
    return {
      unitPrice: Math.round(monthlyBase * defaultTerm * 100) / 100,
      installmentsCount: defaultTerm,
    };
  }
  return {
    unitPrice: toNumber(product.equipmentPrice),
    installmentsCount: product.comodatoMonths ?? 1,
  };
}
