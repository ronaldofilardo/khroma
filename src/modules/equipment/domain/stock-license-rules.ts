import type { StockLicenseState } from './stock-tracking-stage-types';

export type LicenseChargeSnapshot = {
  readonly status: 'EMITIDA' | 'PAGA' | 'VENCIDA' | 'CANCELADA' | 'ESTORNADA';
  readonly dueDate: Date;
  readonly period: string;
  readonly paidAt: Date | null;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
};

export type StockLicenseSummary = {
  readonly state: StockLicenseState;
  readonly latestPeriod: string | null;
  readonly overdueCount: number;
};

function isChargeOverdue(charge: LicenseChargeSnapshot, referenceNow: Date): boolean {
  if (charge.status === 'VENCIDA') return true;
  return charge.status === 'EMITIDA' && charge.paidAt === null && charge.dueDate.getTime() < referenceNow.getTime();
}

export function deriveLicenseBillingSummary(input: {
  readonly isInstalled: boolean;
  readonly charges: readonly LicenseChargeSnapshot[];
  readonly referenceNow?: Date;
}): StockLicenseSummary {
  if (!input.isInstalled) {
    return { state: 'NOT_APPLICABLE', latestPeriod: null, overdueCount: 0 };
  }
  const referenceNow = input.referenceNow ?? new Date();
  const validCharges = input.charges
    .filter((charge) => charge.status !== 'CANCELADA' && charge.status !== 'ESTORNADA')
    .sort((left, right) => right.dueDate.getTime() - left.dueDate.getTime());

  const latestPeriod = validCharges[0]?.period ?? null;
  if (validCharges.length === 0) {
    return { state: 'NO_CHARGE', latestPeriod: null, overdueCount: 0 };
  }

  const overdueCount = validCharges.filter((charge) => isChargeOverdue(charge, referenceNow)).length;
  if (overdueCount > 0) {
    return { state: 'OVERDUE', latestPeriod, overdueCount };
  }

  const openCharges = validCharges.filter((charge) => charge.status === 'EMITIDA');
  if (openCharges.some((charge) => charge.integratorReportedPaidAt !== null)) {
    return { state: 'PAYMENT_REPORTED', latestPeriod, overdueCount: 0 };
  }
  if (openCharges.some((charge) => charge.boletoSentAt !== null)) {
    return { state: 'AWAITING_PAYMENT', latestPeriod, overdueCount: 0 };
  }
  if (openCharges.length > 0) {
    return { state: 'BOLETO_GENERATED', latestPeriod, overdueCount: 0 };
  }

  return { state: 'UP_TO_DATE', latestPeriod, overdueCount: 0 };
}
