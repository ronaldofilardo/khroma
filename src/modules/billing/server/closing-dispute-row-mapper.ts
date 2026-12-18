import { toNumber } from '@/modules/billing/server/amount';
import {
  computeDisputeSlaStatus,
  type DisputeSlaStatus,
} from '@/modules/billing/domain/closing-dispute-sla-rules';

const DAY_MS = 86_400_000;

export interface OpenDisputeRow {
  readonly id: string;
  readonly status: string;
  readonly integratorId: string;
  readonly integratorName: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly period: string;
  readonly reportStatus: string;
  readonly cutoffDate: string | null;
  readonly dueDate: string | null;
  readonly lineDescription: string;
  readonly lineAmount: number;
  readonly reasonCode: string;
  readonly reason: string;
  readonly resolutionNote: string | null;
  readonly openedAt: string;
  readonly resolvedAt: string | null;
  readonly daysOpen: number;
  readonly slaStatus: DisputeSlaStatus;
}

export type RawDisputeRecord = {
  readonly id: string;
  readonly status?: string;
  readonly organizationId: string;
  readonly managerId?: string | null;
  readonly reasonCode?: string;
  readonly reason: string;
  readonly resolutionNote?: string | null;
  readonly openedAt: Date;
  readonly resolvedAt?: Date | null;
  readonly report: {
    readonly period: string;
    readonly status?: string;
    readonly cutoffDate?: Date | null;
    readonly dueDate?: Date | null;
  };
  readonly line: { readonly description: string; readonly amount: { toString(): string } };
};

export function mapDisputeRows(
  disputes: readonly RawDisputeRecord[],
  names: ReadonlyMap<string, string>,
  minDaysBeforeDue: number,
  now: Date,
): OpenDisputeRow[] {
  return disputes.map((dispute) => ({
    id: dispute.id,
    status: dispute.status ?? 'ABERTA',
    integratorId: dispute.organizationId,
    integratorName: names.get(dispute.organizationId) ?? 'Integrador',
    managerId: dispute.managerId ?? null,
    managerName: dispute.managerId ? (names.get(dispute.managerId) ?? 'Gestor') : null,
    period: dispute.report.period,
    reportStatus: dispute.report.status ?? 'GERADO',
    cutoffDate: dispute.report.cutoffDate ? dispute.report.cutoffDate.toISOString() : null,
    dueDate: dispute.report.dueDate ? dispute.report.dueDate.toISOString() : null,
    lineDescription: dispute.line.description,
    lineAmount: toNumber(dispute.line.amount),
    reasonCode: dispute.reasonCode ?? 'OUTRA',
    reason: dispute.reason,
    resolutionNote: dispute.resolutionNote ?? null,
    openedAt: dispute.openedAt.toISOString(),
    resolvedAt: dispute.resolvedAt ? dispute.resolvedAt.toISOString() : null,
    daysOpen: Math.max(0, Math.floor((now.getTime() - dispute.openedAt.getTime()) / DAY_MS)),
    slaStatus: computeDisputeSlaStatus({
      now,
      dueDate: dispute.report.dueDate ?? null,
      cutoffDate: dispute.report.cutoffDate ?? null,
      minDaysBeforeDue,
    }),
  }));
}
