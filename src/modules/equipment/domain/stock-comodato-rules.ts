import type { StockComodatoState } from './stock-tracking-stage-types';

export type ComodatoInstallmentSnapshot = {
  readonly status: 'EMITIDA' | 'PAGA' | 'VENCIDA' | 'CANCELADA' | 'ESTORNADA';
  readonly dueDate: Date;
  readonly paidAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
};

type ComodatoLinkSnapshot = {
  readonly linkStatus: 'RESERVED' | 'ACTIVE' | 'REPLACED_RMA' | 'RELEASED';
  readonly totalInstallments: number;
  readonly installments: readonly ComodatoInstallmentSnapshot[];
};

export type StockComodatoSummary = {
  readonly state: StockComodatoState;
  readonly paidCount: number;
  readonly totalCount: number;
  readonly overdueCount: number;
  readonly reportedPendingCount: number;
};

function selectPrimaryLink(links: readonly ComodatoLinkSnapshot[]): ComodatoLinkSnapshot | null {
  return links.find((link) => link.linkStatus === 'ACTIVE') ?? links.find((link) => link.linkStatus === 'RESERVED') ?? null;
}

function isInstallmentOverdue(entry: ComodatoInstallmentSnapshot, referenceNow: Date): boolean {
  if (entry.status === 'VENCIDA') return true;
  return entry.status === 'EMITIDA' && entry.paidAt === null && entry.dueDate.getTime() < referenceNow.getTime();
}

export function deriveComodatoSummary(
  links: readonly ComodatoLinkSnapshot[],
  referenceNow: Date = new Date(),
): StockComodatoSummary {
  const primary = selectPrimaryLink(links);
  if (!primary) {
    return { state: 'NONE', paidCount: 0, totalCount: 0, overdueCount: 0, reportedPendingCount: 0 };
  }
  const validRows = primary.installments.filter((row) => row.status !== 'CANCELADA' && row.status !== 'ESTORNADA');
  const paidCount = validRows.filter((row) => row.status === 'PAGA').length;
  const totalCount = Math.max(primary.totalInstallments, validRows.length);
  const overdueCount = validRows.filter((row) => isInstallmentOverdue(row, referenceNow)).length;
  const reportedPendingCount = validRows.filter((row) => row.status !== 'PAGA' && row.integratorReportedPaidAt !== null).length;

  if (primary.linkStatus === 'RESERVED') {
    return { state: 'RESERVED', paidCount, totalCount, overdueCount, reportedPendingCount };
  }
  if (overdueCount > 0) {
    return { state: 'OVERDUE', paidCount, totalCount, overdueCount, reportedPendingCount };
  }
  if (totalCount > 0 && paidCount >= totalCount) {
    return { state: 'PAID_OFF', paidCount, totalCount, overdueCount, reportedPendingCount };
  }
  return { state: 'ACTIVE', paidCount, totalCount, overdueCount, reportedPendingCount };
}
