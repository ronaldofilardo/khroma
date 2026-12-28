import type { ExecutiveServiceMarginRow } from '@/modules/billing/server/executive-dashboard-types';
import { formatCurrencyBrl } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

export function ServicesMarginTable({
  rows,
}: {
  readonly rows: readonly ExecutiveServiceMarginRow[];
}) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <Heading as="h2" variant="section">Margem líquida por serviço</Heading>
        <p className="text-xs text-[var(--text-muted)]">Base apurada na distribuição do período (fornecedor e gestor descontados).</p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-[var(--radius-sm)] bg-[var(--surface-subtle)] px-3 py-6 text-center text-sm text-[var(--text-muted)]">
          Nenhum lote de distribuição gerado para este período.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                <th className="py-2 pr-3">Serviço</th>
                <th className="py-2 pr-3 text-right">Licenças</th>
                <th className="py-2 pr-3 text-right">Bruto</th>
                <th className="py-2 pr-3 text-right">Repasses</th>
                <th className="py-2 text-right">Líquido SUPORTE</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.productId} className="border-b border-[var(--border-subtle)] last:border-b-0">
                  <td className="py-2 pr-3">
                    <span className="font-medium text-[var(--text-primary)]">{row.productName}</span>
                    <span className="ml-2 font-mono text-xs text-[var(--text-muted)]">{row.productCode}</span>
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                    {row.licenseCount}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {formatCurrencyBrl(row.grossAmount)}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                    {formatCurrencyBrl(row.repassAmount)}
                  </td>
                  <td className="py-2 text-right font-mono text-xs font-semibold tabular-nums text-[var(--accent-brand-text)]">
                    {formatCurrencyBrl(row.supportNetAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
