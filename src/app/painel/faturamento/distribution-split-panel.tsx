import { Heading } from '@/design-system/typography/heading';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { DistributionPayload } from '@/modules/billing/server/faturamento-distribution-service';

type Props = {
  readonly scope: string;
  readonly distribution: DistributionPayload;
};

const METRIC_CARD = 'rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3';
const METRIC_LABEL = 'text-xs text-[var(--text-muted)]';
const METRIC_VALUE = 'text-sm font-bold text-[var(--text-primary)]';

export function DistributionSplitPanel({ scope, distribution }: Props) {
  return (
    <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
      <div className="flex flex-col gap-1">
        <Heading as="h2" variant="h3">
          Repasses por Produto e Envolvido (Seção F)
        </Heading>
        <p className="text-xs text-[var(--text-muted)]">
          Apuração institucional do período: a taxa operacional de R$ 2,00 é integralmente Khroma
          Suporte e fica fora da base distribuível.
        </p>
      </div>

      {scope === 'INTEGRADOR' && distribution.margin && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className={METRIC_CARD}>
            <span className={METRIC_LABEL}>Licenças Pagas ao Suporte</span>
            <div className={METRIC_VALUE}>{formatMoney(distribution.margin.paidToSupport)}</div>
          </div>
          <div className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3">
            <span className="text-xs text-[var(--status-active-text)]">
              Recebido dos Consumidores
            </span>
            <div className="text-sm font-bold text-[var(--status-active-text)]">
              {formatMoney(distribution.margin.receivedFromConsumers)}
            </div>
          </div>
          <div className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3">
            <span className="text-xs text-[var(--status-info-text)]">Margem Comercial Estimada</span>
            <div className="text-sm font-bold text-[var(--status-info-text)]">
              {formatMoney(distribution.margin.grossMargin)}
            </div>
          </div>
        </div>
      )}

      {(scope === 'SUPORTE' || scope === 'GESTOR') && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2">Produto</th>
                <th className="py-2">Ator</th>
                <th className="py-2">Papel</th>
                <th className="py-2">%</th>
                <th className="py-2">Base (R$)</th>
                <th className="py-2">Repasse (R$)</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {distribution.rows.map((row) => (
                <tr key={row.id}>
                  <td className="py-2 font-medium text-[var(--text-primary)]">{row.productName}</td>
                  <td className="py-2">{row.actor}</td>
                  <td className="py-2">{row.role}</td>
                  <td className="py-2 font-mono">{(row.sharePercent * 100).toFixed(0)}%</td>
                  <td className="py-2">{formatMoney(row.baseAmount)}</td>
                  <td className="py-2 font-semibold text-[var(--status-active-text)]">
                    {formatMoney(row.amount)}
                  </td>
                  <td className="py-2">
                    <span className="rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-[var(--text-secondary)]">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
              {scope === 'SUPORTE' && (
                <tr className="bg-[var(--status-active-surface)] font-semibold text-[var(--status-active-text)]">
                  <td className="py-2">Taxa Operacional</td>
                  <td className="py-2">SUPORTE KHROMA</td>
                  <td className="py-2">—</td>
                  <td className="py-2">100%</td>
                  <td className="py-2">{formatMoney(distribution.feeExcludedTotal)}</td>
                  <td className="py-2">{formatMoney(distribution.feeExcludedTotal)}</td>
                  <td className="py-2">
                    <span className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-1.5 py-0.5">
                      FORA DA BASE
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
