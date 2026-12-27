type DecimalLike = { toString(): string };

export type DistributionLineDto = {
  readonly id: string;
  readonly actor: string;
  readonly role: string;
  readonly actorOrgId: string | null;
  readonly actorCompanyId: string | null;
  readonly companyName: string | null;
  readonly sharePercent: number;
  readonly baseAmount: number;
  readonly amount: number;
  readonly status: string;
  readonly invoiceId: string | null;
  readonly invoiceNumber: string | null;
  readonly invoiceAmount: number | null;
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

export type RawLine = {
  readonly id: string;
  readonly actor: string;
  readonly role: string;
  readonly actorOrgId: string | null;
  readonly actorCompanyId?: string | null;
  readonly sharePercent: DecimalLike;
  readonly baseAmount: DecimalLike;
  readonly amount: DecimalLike;
  readonly status: string;
  readonly invoiceId?: string | null;
  readonly invoiceNumber?: string | null;
  readonly invoiceAmount?: DecimalLike | number | null;
  readonly invoiceStatus?: string;
  readonly invoiceValidatedAt?: Date | null;
  readonly paidAt?: Date | null;
  readonly description: string;
};

export type RawRun = {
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
