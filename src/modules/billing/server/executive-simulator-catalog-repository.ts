import type { TenantTransaction } from '@/server/tenant-transaction';
import { roundAmount, toNumber } from '@/modules/billing/domain/decimal-rules';
import type {
  SimulatorCatalogProduct,
  SimulatorTermMonths,
  SimulatorTermPricing,
} from '@/modules/billing/domain/executive-catalog-simulation-types';

const TERMS: readonly SimulatorTermMonths[] = [24, 36, 48];

function pickMonthlyShare(
  part: { readonly shareAmount: unknown; readonly sharePercent: unknown },
  monthlyCharge: number,
  term: SimulatorTermMonths,
  isHardware: boolean,
): number {
  const fixedAmount = toNumber(part.shareAmount ?? 0);
  if (fixedAmount > 0) return isHardware ? roundAmount(fixedAmount / term) : roundAmount(fixedAmount);
  const pct = toNumber(part.sharePercent ?? 0);
  return roundAmount(monthlyCharge * (pct / 100));
}

function pickComodatoTotal(
  entry: { readonly price24: unknown; readonly price36: unknown; readonly price48: unknown } | undefined,
  term: SimulatorTermMonths,
  equipmentBase: number,
): number {
  const byTerm: Record<SimulatorTermMonths, unknown> = {
    24: entry?.price24,
    36: entry?.price36,
    48: entry?.price48,
  };
  return toNumber(byTerm[term] ?? equipmentBase);
}

function buildTermPricing(
  product: {
    readonly isHardware: boolean;
    readonly equipmentPrice: unknown;
    readonly licensePrices: readonly { readonly termMonths: number; readonly amount: unknown }[];
    readonly comodatoPriceEntries: readonly { readonly price24: unknown; readonly price36: unknown; readonly price48: unknown }[];
    readonly companyLinks: readonly { readonly repassAmount: unknown }[];
    readonly participations: readonly { readonly actor: string; readonly termMonths: number | null; readonly sharePercent: unknown; readonly shareAmount: unknown }[];
  },
  term: SimulatorTermMonths,
): SimulatorTermPricing {
  const equipmentBase = toNumber(product.equipmentPrice ?? 0);
  const linkRepass = toNumber(product.companyLinks[0]?.repassAmount ?? 0);
  const comodatoTotal = pickComodatoTotal(product.comodatoPriceEntries[0], term, equipmentBase);
  const licenseMatch = product.licensePrices.find((lp) => lp.termMonths === term) ?? product.licensePrices[0];
  const monthlyCharge = product.isHardware
    ? roundAmount(comodatoTotal / term)
    : roundAmount(toNumber(licenseMatch?.amount ?? 0));

  const matchingParts = product.participations.filter(
    (part) => (part.actor === 'FORNECEDOR' || part.actor === 'GESTOR') && (part.termMonths === null || part.termMonths === term),
  );
  const partPayable = matchingParts.reduce(
    (sum, part) => sum + pickMonthlyShare(part, monthlyCharge, term, product.isHardware),
    0,
  );
  const fallbackRepass = product.isHardware && linkRepass > 0 ? roundAmount(linkRepass / term) : 0;

  return {
    monthlyCharge,
    monthlyPayable: roundAmount(partPayable > 0 ? partPayable : fallbackRepass),
    hardwareTotalCost: product.isHardware ? roundAmount(equipmentBase > 0 ? equipmentBase : comodatoTotal) : 0,
  };
}

export async function querySimulatorCatalogTx(
  tx: TenantTransaction,
): Promise<readonly SimulatorCatalogProduct[]> {
  const products = await tx.product.findMany({
    where: { active: true, deletedAt: null },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      hasComodato: true,
      equipmentPrice: true,
      licensePrices: { where: { validTo: null }, select: { termMonths: true, amount: true } },
      comodatoPriceEntries: { orderBy: { createdAt: 'desc' }, take: 1, select: { price24: true, price36: true, price48: true } },
      companyLinks: { where: { validTo: null }, take: 1, select: { repassAmount: true } },
      participations: { where: { status: 'APROVADA', validTo: null }, select: { actor: true, termMonths: true, sharePercent: true, shareAmount: true } },
    },
    orderBy: [{ isHardware: 'desc' }, { name: 'asc' }],
    take: 40,
  });

  return products
    .filter((product) => !product.isHardware || product.hasComodato)
    .map((product) => {
      const pricingByTerm = {} as Record<SimulatorTermMonths, SimulatorTermPricing>;
      for (const term of TERMS) {
        pricingByTerm[term] = buildTermPricing(product, term);
      }
      return {
        id: product.id,
        code: product.code,
        name: product.name,
        kind: product.isHardware ? 'equipamento' : 'servico',
        pricingByTerm,
      };
    });
}
