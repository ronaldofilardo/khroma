import type { RawDispute, RawReport } from './finance-raw-panel-types';
import type { DisputeDto, ReportDto } from './dto';
import { getContestationError } from '@/modules/billing/domain/closing-cycle-rules';

function toDisputeDto(dispute: RawDispute | undefined): DisputeDto | null {
  if (dispute === undefined) return null;
  return {
    id: dispute.id,
    status: dispute.status,
    reason: dispute.reason,
    resolutionNote: dispute.resolutionNote,
    openedAt: dispute.openedAt.toISOString(),
  };
}

/** Serializa relatórios de fechamento com versão, corte, valor retido, ciclo e complementares. */
export function toReportDtos(reports: readonly RawReport[], now: Date = new Date()): ReportDto[] {
  return reports.map((report) => ({
    id: report.id,
    period: report.period,
    version: report.version ?? 1,
    dueDate: report.dueDate === null ? null : report.dueDate.toISOString(),
    cutoffDate: report.cutoffDate ? report.cutoffDate.toISOString() : null,
    heldAmount: report.heldAmount === undefined ? 0 : Number(String(report.heldAmount)),
    total: Number(String(report.totalAmount)),
    status: report.status,
    asaasChargeId: report.asaasChargeId,
    generatedAt: report.generatedAt.toISOString(),
    paidAt: report.paidAt === null ? null : report.paidAt.toISOString(),
    canContest:
      getContestationError({ status: report.status, cutoffDate: report.cutoffDate ?? null, now }) ===
      null,
    lines: report.lines.map((line) => ({
      id: line.id,
      type: line.type,
      description: line.description,
      quantity: line.quantity ?? 1,
      unitPrice: line.unitPrice === undefined ? 0 : Number(String(line.unitPrice)),
      amount: Number(String(line.amount)),
      licenseCycle: line.licenseCycle ?? null,
      informational: line.informational === true,
      feeChargePaidAt: line.feeChargePaidAt ? line.feeChargePaidAt.toISOString() : null,
      installmentLabel: line.installmentLabel ?? null,
      dispute: toDisputeDto(line.disputes?.[0]),
    })),
    complementCharges: (report.complementCharges ?? []).map((entry) => ({
      id: entry.id,
      amount: Number(String(entry.amount)),
      dueDate: entry.dueDate.toISOString(),
      status: entry.status,
      paidAt: entry.paidAt ? entry.paidAt.toISOString() : null,
    })),
  }));
}
