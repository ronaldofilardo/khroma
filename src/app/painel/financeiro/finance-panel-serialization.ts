import type {
  AccountOptionDto,
  BlockDto,
  ChargeDto,
  FinancePanelDto,
  ReportDto,
} from './dto';
import type { RawPanel } from './finance-raw-panel-types';

function toIso(date: Date | null): string | null {
  return date === null ? null : date.toISOString();
}

/** Serializa o painel bruto em DTOs (Decimal/Date → primitivos). */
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
