/** Neutraliza fórmulas (R-46) e formata célula CSV com aspas duplas. */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface ClosingCsvRowInput {
  readonly organizationId: string;
  readonly period: string;
  readonly version?: number;
  readonly status: string;
  readonly cutoffDate?: Date | null;
  readonly dueDate: Date | null;
  readonly totalAmount: { toString(): string };
  readonly heldAmount?: { toString(): string };
  readonly lines: readonly unknown[];
}

function fmtDate(date: Date | null | undefined): string {
  return date ? date.toISOString().slice(0, 10) : '';
}

/** Gera CSV de fechamentos do período com proteção anti-CSV-injection. */
export function buildClosingReportsCsv(
  reports: readonly ClosingCsvRowInput[],
  orgNames: Readonly<Record<string, string>>,
): string {
  const header = ['Integrador', 'Periodo', 'Versao', 'Status', 'Corte', 'Vencimento', 'Bruto', 'Retido', 'Liquido', 'Linhas'];
  const rows = reports.map((report) => {
    const gross = Number(report.totalAmount.toString());
    const held = report.heldAmount ? Number(report.heldAmount.toString()) : 0;
    const net = Math.max(gross - held, 0);
    return [
      orgNames[report.organizationId] ?? report.organizationId,
      report.period,
      report.version ?? 1,
      report.status,
      fmtDate(report.cutoffDate),
      fmtDate(report.dueDate),
      gross.toFixed(2),
      held.toFixed(2),
      net.toFixed(2),
      report.lines.length,
    ].map(escapeCsvCell).join(',');
  });
  return [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}
