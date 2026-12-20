import type {
  AccountOptionDto,
  BlockDto,
  ChargeDto,
  FinancePanelDto,
} from './dto';
import { toReportDtos } from './report-serialization';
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
    if (charge.channel !== 'INTEGRADOR_ASAAS' && charge.status === 'PAGA') {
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
  const isActivation =
    charge.channel !== 'INTEGRADOR_ASAAS' &&
    isActivationCharge({ priorPaidChargesCount, split: charge.split });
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
    split: charge.split,
    asaasChargeId: charge.asaasChargeId,
    asaasInvoiceUrl: charge.asaasInvoiceUrl ?? null,
    installmentNumber: charge.installmentNumber ?? null,
    totalInstallments: charge.totalInstallments ?? null,
    installmentLabel: charge.installmentLabel ?? null,
    settlementSource: charge.settlementSource ?? null,
    lastSyncedAt: charge.lastSyncedAt ? charge.lastSyncedAt.toISOString() : null,
    isSandbox: charge.isSandbox ?? false,
    paidAt: toIso(charge.paidAt),
    confirmedBy: charge.confirmedBy,
    activationStep: isActivation ? resolveActivationStep(view) : null,
    isFirstLicense: isActivation || charge.confirmedBy !== null || charge.boletoSentAt !== null,
    boletoSentAt: toIso(charge.boletoSentAt),
    boletoReference: charge.boletoReference ?? null,
    hasComodato: charge.items.some((line) => line.type === 'COMODATO'),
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

  const reports = toReportDtos(raw.reports);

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
