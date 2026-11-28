/**
 * DTOs serializáveis do painel financeiro (Sprints E e F).
 * Converte Decimal/Date em primitivos; o total sempre reproduz a soma
 * das linhas (aceite da Sprint E).
 */

export type ChargeLineDto = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly amount: number;
};

export type ChargeDto = {
  readonly id: string;
  readonly accountId: string;
  readonly accountName: string;
  readonly period: string;
  readonly dueDate: string;
  readonly total: number;
  readonly channel: string;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly paidAt: string | null;
  readonly lines: readonly ChargeLineDto[];
};

export type ReportLineDto = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly amount: number;
};

export type ReportDto = {
  readonly id: string;
  readonly period: string;
  readonly dueDate: string | null;
  readonly total: number;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly generatedAt: string;
  readonly paidAt: string | null;
  readonly lines: readonly ReportLineDto[];
};

export type BlockDto = {
  readonly id: string;
  readonly scope: string;
  readonly consumerAccountId: string | null;
  readonly reason: string;
  readonly startedAt: string;
};

export type AccountOptionDto = {
  readonly id: string;
  readonly name: string;
  readonly dueDay: number;
};

export type FinancePanelDto = {
  readonly accounts: readonly AccountOptionDto[];
  readonly charges: readonly ChargeDto[];
  readonly reports: readonly ReportDto[];
  readonly blocks: readonly BlockDto[];
};

type DecimalLike = { toString(): string };

type RawLine = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly amount: DecimalLike;
  readonly quantity?: number;
  readonly unitPrice?: DecimalLike;
};

type RawCharge = {
  readonly id: string;
  readonly consumerAccountId: string;
  readonly period: string;
  readonly dueDate: Date;
  readonly totalAmount: DecimalLike;
  readonly channel: string;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly paidAt: Date | null;
  readonly consumerAccount: { readonly name: string };
  readonly items: readonly RawLine[];
};

type RawReport = {
  readonly id: string;
  readonly period: string;
  readonly dueDate: Date | null;
  readonly totalAmount: DecimalLike;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly generatedAt: Date;
  readonly paidAt: Date | null;
  readonly lines: readonly RawLine[];
};

type RawBlock = {
  readonly id: string;
  readonly scope: string;
  readonly consumerAccountId: string | null;
  readonly reason: string;
  readonly startedAt: Date;
};

type RawPanel = {
  readonly accounts: readonly { readonly id: string; readonly name: string; readonly dueDay: number }[];
  readonly charges: readonly RawCharge[];
  readonly reports: readonly RawReport[];
  readonly openBlocks: readonly RawBlock[];
};

function toIso(date: Date | null): string | null {
  return date === null ? null : date.toISOString();
}

export function toFinanceDto(raw: RawPanel): FinancePanelDto {
  const charges: ChargeDto[] = raw.charges.map((charge) => ({
    id: charge.id,
    accountId: charge.consumerAccountId,
    accountName: charge.consumerAccount.name,
    period: charge.period,
    dueDate: charge.dueDate.toISOString(),
    total: Number(String(charge.totalAmount)),
    channel: charge.channel,
    status: charge.status,
    asaasChargeId: charge.asaasChargeId,
    paidAt: toIso(charge.paidAt),
    lines: charge.items.map((line) => ({
      id: line.id,
      type: line.type,
      description: line.description,
      amount: Number(String(line.amount)),
    })),
  }));

  const reports: ReportDto[] = raw.reports.map((report) => ({
    id: report.id,
    period: report.period,
    dueDate: toIso(report.dueDate),
    total: Number(String(report.totalAmount)),
    status: report.status,
    asaasChargeId: report.asaasChargeId,
    generatedAt: report.generatedAt.toISOString(),
    paidAt: toIso(report.paidAt),
    lines: report.lines.map((line) => ({
      id: line.id,
      type: line.type,
      description: line.description,
      quantity: line.quantity ?? 1,
      unitPrice: line.unitPrice === undefined ? 0 : Number(String(line.unitPrice)),
      amount: Number(String(line.amount)),
    })),
  }));

  const blocks: BlockDto[] = raw.openBlocks.map((block) => ({
    id: block.id,
    scope: block.scope,
    consumerAccountId: block.consumerAccountId,
    reason: block.reason,
    startedAt: block.startedAt.toISOString(),
  }));

  const accounts: AccountOptionDto[] = raw.accounts.map((account) => ({
    id: account.id,
    name: account.name,
    dueDay: account.dueDay,
  }));

  return { accounts, charges, reports, blocks };
}
