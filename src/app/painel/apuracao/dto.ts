import type { DistributionLineDto, DistributionRunDto, RawRun } from './dto-types';

export type { DistributionLineDto, DistributionRunDto };

function toNumber(value: { toString(): string } | number): number {
  return typeof value === 'number' ? value : Number(String(value));
}

export function toDistributionDto(
  raw: readonly RawRun[],
  companyNames: Readonly<Record<string, string>> = {},
  invoiceAmountsById: Readonly<Record<string, number>> = {},
): DistributionRunDto[] {
  return raw.map((run) => ({
    id: run.id,
    period: run.period,
    productCode: run.productCode,
    productName: run.productName,
    baseAmount: toNumber(run.baseAmount),
    licenseCount: run.licenseCount,
    reportCount: run.reportCount,
    feeExcludedAmount: toNumber(run.feeExcludedAmount),
    status: run.status,
    generatedAt: run.generatedAt.toISOString(),
    paidAt: run.paidAt === null ? null : run.paidAt.toISOString(),
    reconciledAt: run.reconciledAt === null ? null : run.reconciledAt.toISOString(),
    lines: run.lines.map((line): DistributionLineDto => {
      const companyId = line.actorCompanyId ?? null;
      const invoiceId = line.invoiceId ?? null;
      const mappedAmount = invoiceId ? (invoiceAmountsById[invoiceId] ?? null) : null;
      return {
        id: line.id,
        actor: line.actor,
        role: line.role,
        actorOrgId: line.actorOrgId,
        actorCompanyId: companyId,
        companyName: companyId ? (companyNames[companyId] ?? null) : null,
        sharePercent: toNumber(line.sharePercent),
        baseAmount: toNumber(line.baseAmount),
        amount: toNumber(line.amount),
        status: line.status,
        invoiceId,
        invoiceNumber: line.invoiceNumber ?? null,
        invoiceAmount: mappedAmount ?? (line.invoiceAmount !== null && line.invoiceAmount !== undefined ? toNumber(line.invoiceAmount) : null),
        invoiceStatus: line.invoiceStatus ?? 'AGUARDANDO_NF',
        invoiceValidatedAt: line.invoiceValidatedAt ? line.invoiceValidatedAt.toISOString() : null,
        paidAt: line.paidAt ? line.paidAt.toISOString() : null,
        description: line.description,
      };
    }),
  }));
}
