export type AsaasFeeLineLike = {
  readonly id?: string;
  readonly type: string;
  readonly description: string;
  readonly amount: number | { toString(): string };
  readonly installmentLabel?: string | null;
  readonly feeChargePaidAt?: Date | string | null;
};

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatPaidDate(value: Date | string | null | undefined): string {
  if (!value) return 'data não informada';
  const parsed = typeof value === 'string' ? new Date(value) : value;
  return parsed.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

/**
 * Resumo e detalhe das taxas operacionais Asaas no fechamento mensal.
 * Não exibe valor cobrado do cliente final (`Charge.totalAmount`).
 */
export function ReportAsaasFeeSummary({
  lines,
}: {
  readonly lines: readonly AsaasFeeLineLike[];
}) {
  const feeLines = lines.filter((line) => line.type === 'FEE');
  if (feeLines.length === 0) return null;

  const totalFees = feeLines.reduce((sum, line) => sum + Number(String(line.amount)), 0);

  return (
    <div className="mt-3 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[var(--text-primary)]">
          Taxas operacionais Asaas: {feeLines.length} parcela(s) paga(s) × R$ 2,00 = {formatMoney(totalFees)}
        </span>
        <span className="text-[11px] text-[var(--text-secondary)]">
          Taxas operacionais não são contestáveis nem estornáveis.
        </span>
      </div>
      <ul className="mt-2 space-y-1 border-t border-[var(--color-border-subtle)] pt-2 text-[11px] text-[var(--text-secondary)]">
        {feeLines.map((line, index) => (
          <li key={line.id ?? `fee-${index}`} className="flex flex-wrap justify-between gap-2">
            <span>{line.installmentLabel ?? line.description}</span>
            <span className="font-mono">
              Pago em {formatPaidDate(line.feeChargePaidAt)} · {formatMoney(Number(String(line.amount)))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
