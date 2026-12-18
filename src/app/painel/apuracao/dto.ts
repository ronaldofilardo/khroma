/**
 * DTOs serializáveis da apuração (Sprint I).
 * Converte Decimal/Date em primitivos antes de repassar ao cliente; a soma
 * das linhas reproduz a base apurada.
 */

type DecimalLike = { toString(): string };

export type DistributionLineDto = {
  readonly id: string;
  readonly actor: string;
  readonly role: string;
  readonly actorOrgId: string | null;
  readonly sharePercent: number;
  readonly baseAmount: number;
  readonly amount: number;
  readonly status: string;
  readonly invoiceNumber: string | null;
  readonly invoiceStatus: string;
  readonly invoiceValidatedAt: string | null;
  readonly paidAt: string | null;
  readonly description: string;
};

export type DistributionRunDto = {
  readonly id: string;
  readonly period: string;
  readonly productCode: string;
  readonly productName: string;
  readonly baseAmount: number;
  readonly licenseCount: number;
  readonly reportCount: number;
  readonly feeExcludedAmount: number;
  readonly status: string;
  readonly generatedAt: string;
  readonly paidAt: string | null;
  readonly reconciledAt: string | null;
  readonly lines: readonly DistributionLineDto[];
};

type RawLine = {
  readonly id: string;
  readonly actor: string;
  readonly role: string;
  readonly actorOrgId: string | null;
  readonly sharePercent: DecimalLike;
  readonly baseAmount: DecimalLike;
  readonly amount: DecimalLike;
  readonly status: string;
  readonly invoiceNumber?: string | null;
  readonly invoiceStatus?: string;
  readonly invoiceValidatedAt?: Date | null;
  readonly paidAt?: Date | null;
  readonly description: string;
};

type RawRun = {
  readonly id: string;
  readonly period: string;
  readonly productCode: string;
  readonly productName: string;
  readonly baseAmount: DecimalLike;
  readonly licenseCount: number;
  readonly reportCount: number;
  readonly feeExcludedAmount: DecimalLike;
  readonly status: string;
  readonly generatedAt: Date;
  readonly paidAt: Date | null;
  readonly reconciledAt: Date | null;
  readonly lines: readonly RawLine[];
};

function toNumber(value: DecimalLike): number {
  return Number(String(value));
}

export function toDistributionDto(raw: readonly RawRun[]): DistributionRunDto[] {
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
    lines: run.lines.map((line) => ({
      id: line.id,
      actor: line.actor,
      role: line.role,
      actorOrgId: line.actorOrgId,
      sharePercent: toNumber(line.sharePercent),
      baseAmount: toNumber(line.baseAmount),
      amount: toNumber(line.amount),
      status: line.status,
      invoiceNumber: line.invoiceNumber ?? null,
      invoiceStatus: line.invoiceStatus ?? 'AGUARDANDO_NF',
      invoiceValidatedAt: line.invoiceValidatedAt ? line.invoiceValidatedAt.toISOString() : null,
      paidAt: line.paidAt ? line.paidAt.toISOString() : null,
      description: line.description,
    })),
  }));
}
