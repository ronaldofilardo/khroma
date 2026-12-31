import { isActivationCharge, isOpenCharge } from '@/modules/billing/domain/activation-charge-rules';
import { isWithdrawalOverdue } from '@/modules/billing/domain/comodato-withdrawal-rules';
import { toNumber } from '@/modules/billing/server/amount';
import type { GestorChargeHealthRow } from './gestor-health-read-types';
import type {
  GestorIntegratorB2bSummaryDto,
  GestorIntegratorClosingDto,
  GestorIntegratorComodatoDto,
  GestorIntegratorFirstLicenseDto,
  GestorIntegratorWithdrawalDto,
} from './gestor-integrator-b2b-types';

type DecimalLike = { toString(): string };
type RawComplement = { readonly id: string; readonly amount: DecimalLike; readonly dueDate: Date; readonly status: string; readonly paidAt: Date | null };
type RawClosing = { readonly id: string; readonly period: string; readonly version: number; readonly status: string; readonly totalAmount: DecimalLike; readonly heldAmount: DecimalLike; readonly cutoffDate: Date | null; readonly dueDate: Date | null; readonly paidAt: Date | null; readonly complementCharges: readonly RawComplement[] };
type RawInstallment = { readonly dueDate: Date; readonly status: string; readonly integratorReportedPaidAt: Date | null };
type RawComodato = { readonly id: string; readonly quantity: number; readonly totalAmount: DecimalLike; readonly status: string; readonly product: { readonly code: string; readonly name: string }; readonly installments: readonly RawInstallment[] };
type RawWithdrawal = { readonly id: string; readonly status: string; readonly remainingInstallments: number; readonly installmentAmount: DecimalLike; readonly returnDeadlineAt: Date; readonly penaltyAmount: DecimalLike | null; readonly inventory: { readonly serialNumber: string; readonly product: { readonly name: string } } };

const toIso = (value: Date | null | undefined): string | null => (value ? value.toISOString() : null);

function mapClosings(rows: readonly RawClosing[]): GestorIntegratorClosingDto[] {
  return rows.map((row) => ({
    id: row.id, period: row.period, version: row.version, status: row.status,
    totalAmount: toNumber(row.totalAmount), heldAmount: toNumber(row.heldAmount),
    cutoffDateIso: toIso(row.cutoffDate), dueDateIso: toIso(row.dueDate), paidAtIso: toIso(row.paidAt),
    complements: row.complementCharges.map((comp) => ({
      id: comp.id, amount: toNumber(comp.amount), dueDateIso: comp.dueDate.toISOString(), status: comp.status, paidAtIso: toIso(comp.paidAt),
    })),
  }));
}

function mapComodatos(rows: readonly RawComodato[]): GestorIntegratorComodatoDto[] {
  return rows.map((row) => {
    const nextOpen = row.installments.find((inst) => inst.status === 'EMITIDA' || inst.status === 'VENCIDA');
    return {
      id: row.id, productLabel: `${row.product.code} — ${row.product.name}`, quantity: row.quantity,
      totalAmount: toNumber(row.totalAmount), status: row.status,
      paidCount: row.installments.filter((inst) => inst.status === 'PAGA').length,
      overdueCount: row.installments.filter((inst) => inst.status === 'VENCIDA').length,
      reportedCount: row.installments.filter((inst) => inst.status === 'EMITIDA' && inst.integratorReportedPaidAt !== null).length,
      totalInstallments: row.installments.length, nextDueDateIso: toIso(nextOpen?.dueDate),
    };
  });
}

function mapWithdrawals(rows: readonly RawWithdrawal[], now: Date): GestorIntegratorWithdrawalDto[] {
  return rows.map((row) => ({
    id: row.id, serialNumber: row.inventory.serialNumber, productName: row.inventory.product.name,
    status: row.status, remainingInstallments: row.remainingInstallments,
    installmentAmount: toNumber(row.installmentAmount), returnDeadlineIso: row.returnDeadlineAt.toISOString(),
    penaltyAmount: row.penaltyAmount !== null ? toNumber(row.penaltyAmount) : null,
    isOverdue: row.status === 'AGUARDANDO_DESTINO' && isWithdrawalOverdue(row.returnDeadlineAt, now),
  }));
}

function mapFirstLicenses(charges: readonly GestorChargeHealthRow[], consumers: readonly { readonly id: string; readonly name: string }[]): GestorIntegratorFirstLicenseDto[] {
  const names = new Map(consumers.map((con) => [con.id, con.name]));
  const paidByConsumer = new Map<string, number>();
  for (const row of charges) {
    if (row.status === 'PAGA') paidByConsumer.set(row.consumerAccountId, (paidByConsumer.get(row.consumerAccountId) ?? 0) + 1);
  }
  return charges
    .filter((row) => isOpenCharge(row.status) && (
      isActivationCharge({ priorPaidChargesCount: paidByConsumer.get(row.consumerAccountId) ?? 0, split: row.split }) ||
      (row.boletoSentAt ?? null) !== null || (row.integratorReportedPaidAt ?? null) !== null
    ))
    .map((row) => ({
      chargeId: row.id, consumerAccountId: row.consumerAccountId, consumerName: names.get(row.consumerAccountId) ?? 'Cliente',
      period: row.period, split: row.split ?? 'UNICO', status: row.status, dueDateIso: row.dueDate.toISOString(),
      boletoSentAtIso: toIso(row.boletoSentAt), integratorReportedPaidAtIso: toIso(row.integratorReportedPaidAt),
    }));
}

export function mapIntegratorB2bSummary(
  raw: {
    readonly closings: readonly RawClosing[]; readonly comodatos: readonly RawComodato[];
    readonly withdrawals: readonly RawWithdrawal[]; readonly charges: readonly GestorChargeHealthRow[];
    readonly consumers: readonly { readonly id: string; readonly name: string }[];
  },
  now: Date,
): GestorIntegratorB2bSummaryDto {
  return {
    closings: mapClosings(raw.closings),
    comodatos: mapComodatos(raw.comodatos),
    withdrawals: mapWithdrawals(raw.withdrawals, now),
    firstLicenses: mapFirstLicenses(raw.charges, raw.consumers),
  };
}
