/**
 * Formas brutas lidas do banco antes da serialização do painel financeiro.
 * Converte Decimal/Date em primitivos em `finance-panel-serialization.ts`.
 */

export type DecimalLike = { toString(): string };

export type RawLine = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly amount: DecimalLike;
  readonly quantity?: number;
  readonly unitPrice?: DecimalLike;
  readonly licenseCycle?: number | null;
  readonly informational?: boolean;
  readonly feeChargePaidAt?: Date | null;
  readonly installmentLabel?: string | null;
  readonly disputes?: readonly RawDispute[];
};

export type RawDispute = {
  readonly id: string;
  readonly status: string;
  readonly reason: string;
  readonly resolutionNote: string | null;
  readonly openedAt: Date;
};

export type RawCharge = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly period: string;
  readonly dueDate: Date;
  readonly totalAmount: DecimalLike;
  readonly channel: string;
  readonly status: string;
  readonly split: string;
  readonly asaasChargeId: string | null;
  readonly asaasInvoiceUrl?: string | null;
  readonly installmentNumber?: number | null;
  readonly totalInstallments?: number | null;
  readonly installmentLabel?: string | null;
  readonly settlementSource?: string | null;
  readonly lastSyncedAt?: Date | null;
  readonly isSandbox?: boolean;
  readonly paidAt: Date | null;
  readonly confirmedBy: string | null;
  readonly boletoSentAt: Date | null;
  readonly boletoReference?: string | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly consumerAccount: { readonly name: string };
  readonly items: readonly RawLine[];
};

export type RawComplementCharge = {
  readonly id: string;
  readonly amount: DecimalLike;
  readonly dueDate: Date;
  readonly status: string;
  readonly paidAt: Date | null;
};

export type RawReport = {
  readonly id: string;
  readonly period: string;
  readonly version?: number;
  readonly dueDate: Date | null;
  readonly totalAmount: DecimalLike;
  readonly heldAmount?: DecimalLike;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly generatedAt: Date;
  readonly paidAt: Date | null;
  readonly cutoffDate?: Date | null;
  readonly lines: readonly RawLine[];
  readonly complementCharges?: readonly RawComplementCharge[];
};

export type RawBlock = {
  readonly id: string;
  readonly scope: string;
  readonly consumerAccountId: string | null;
  readonly reason: string;
  readonly startedAt: Date;
};

export type RawPanel = {
  readonly accounts: readonly { readonly id: string; readonly name: string; readonly dueDay: number }[];
  readonly charges: readonly RawCharge[];
  readonly reports: readonly RawReport[];
  readonly openBlocks: readonly RawBlock[];
};
