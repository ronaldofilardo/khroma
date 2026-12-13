'use client';

import type { ChargeDto, ReportDto } from '@/app/painel/financeiro/dto';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function sumAmounts(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/**
 * Prestação de contas do integrador: informa as 1ªs licenças cheias já quitadas
 * e o resumo em cobrança no fechamento (2ªs proporcionais e 3ª+ cheias).
 */
export function IntegratorMonthlySummary({
  charges,
  report,
}: {
  readonly charges: readonly ChargeDto[];
  readonly report: ReportDto | null;
}) {
  const paidActivations = charges.filter(
    (charge) => charge.isFirstLicense && charge.status === 'PAGA',
  );
  const paidActivationTotal = sumAmounts(paidActivations.map((charge) => charge.total));

  const lines = report?.lines ?? [];
  const prorataLines = lines.filter((line) => line.type === 'LICENSE' && line.licenseCycle === 2);
  const fullLines = lines.filter(
    (line) => line.type === 'LICENSE' && (line.licenseCycle === null || line.licenseCycle >= 3),
  );
  const feeLines = lines.filter((line) => line.type === 'FEE');

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3 text-xs text-[var(--status-active-text)]">
        <div className="font-bold uppercase tracking-wide">
          Prestação de Contas — 1ªs licenças cheias pagas ({paidActivations.length})
        </div>
        <div className="mt-1 text-base font-bold">{formatMoney(paidActivationTotal)}</div>
        <div className="mt-1 opacity-85">
          Informativo das 1ªs licenças já liquidadas na habilitação. Não entram no boleto mensal.
        </div>
      </div>

      <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-xs">
        <div className="font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Em cobrança {report ? `(${report.period} v${report.version})` : ''}
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[var(--color-text-primary)]">
          <span>
            2ªs proporcionais ({prorataLines.length}):{' '}
            <strong>{formatMoney(sumAmounts(prorataLines.map((line) => line.amount)))}</strong>
          </span>
          <span>
            Cheias 3ª+ ({fullLines.length}):{' '}
            <strong>{formatMoney(sumAmounts(fullLines.map((line) => line.amount)))}</strong>
          </span>
          <span>
            Taxas ({feeLines.length}):{' '}
            <strong>{formatMoney(sumAmounts(feeLines.map((line) => line.amount)))}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
