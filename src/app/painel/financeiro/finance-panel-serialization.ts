import type {
  AccountOptionDto,
  BlockDto,
  ChargeDto,
  FinancePanelDto,
  ReportDto,
} from './dto';
import type { RawCharge, RawPanel } from './finance-raw-panel-types';
import { isActivationCharge, isOpenCharge } from '@/modules/billing/domain/activation-charge-rules';
import {
  canReportPayment,
  resolveActivationStep,
} from '@/modules/billing/domain/activation-workflow-rules';

function toIso(date: Date | null): string | null {
  return date === null ? null : date.toISOString();
}

/** Total de cobranças pagas por conta — base da regra da 1ª licença (P3). */
function countPaidByAccount(charges: readonly RawCharge[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const charge of charges) {
    if (charge.status === 'PAGA') {
      totals.set(charge.consumerAccountId, (totals.get(charge.consumerAccountId) ?? 0) + 1);
    }
  }
  return totals;
}

/** Cobranças pagas de fora desta (a própria é excluída da contagem). */
function countOtherPaidCharges(charge: RawCharge, totals: Map<string, number>): number {
  const total = totals.get(charge.consumerAccountId) ?? 0;
  return charge.status === 'PAGA' ? Math.max(total - 1, 0) : total;
}

function toChargeDto(charge: RawCharge, totals: Map<string, number>): ChargeDto {
  const priorPaidChargesCount = countOtherPaidCharges(charge, totals);
  const isActivation = isActivationCharge({ priorPaidChargesCount, split: charge.split });
  const view = {
    status: charge.status,
    boletoSentAt: charge.boletoSentAt,
    integratorReportedPaidAt: charge.integratorReportedPaidAt,
    confirmedBy: charge.confirmedBy,
    priorPaidChargesCount,
    split: charge.split,
  };

  return {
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
    confirmedBy: charge.confirmedBy,
    activationStep: isActivation ? resolveActivationStep(view) : null,
    boletoSentAt: toIso(charge.boletoSentAt),
    integratorReportedPaidAt: toIso(charge.integratorReportedPaidAt),
    canReportPayment: canReportPayment(view),
    canMarkPaid: isOpenCharge(charge.status) && !isActivation,
    lines: charge.items.map((line) => ({
      id: line.id,
      type: line.type,
      description: line.description,
      amount: Number(String(line.amount)),
    })),
  };
}

/** Serializa o painel bruto em DTOs (Decimal/Date → primitivos). */
export function toFinanceDto(raw: RawPanel): FinancePanelDto {
  const paidTotals = countPaidByAccount(raw.charges);
  const charges: ChargeDto[] = raw.charges.map((charge) => toChargeDto(charge, paidTotals));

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
