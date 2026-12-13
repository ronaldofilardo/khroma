'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { SupportRegionRow } from '@/modules/hierarchy/domain/support-overview-rules';

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Produção agregada por região (DDD do integrador) na visão geral do SUPORTE. */
export function SupportRegionSummary({
  regions,
}: {
  readonly regions: readonly SupportRegionRow[];
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Produção por Região (DDD)
      </Heading>
      <Text tone="secondary" className="mb-3 text-xs">
        Consolidação da rede por DDD de atuação dos integradores.
      </Text>

      {regions.length === 0 ? (
        <Text tone="muted">Nenhum integrador cadastrado ainda.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] text-left uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Região (DDD)</th>
                <th className="py-2 pr-3">Integradores</th>
                <th className="py-2 pr-3">Consumidores</th>
                <th className="py-2 pr-3">Licenças Ligadas</th>
                <th className="py-2 pr-3">Desligadas</th>
                <th className="py-2 pr-3 text-right">Faturado</th>
              </tr>
            </thead>
            <tbody>
              {regions.map((row) => (
                <tr key={row.ddd} className="border-b border-[var(--color-border-subtle)]">
                  <td className="py-2 pr-3 font-medium">{row.regionLabel}</td>
                  <td className="py-2 pr-3">{row.integratorsCount}</td>
                  <td className="py-2 pr-3">{row.consumersCount}</td>
                  <td className="py-2 pr-3 text-[var(--status-active-text)]">{row.licensesOn}</td>
                  <td className="py-2 pr-3 text-[var(--color-text-secondary)]">{row.licensesOff}</td>
                  <td className="py-2 pr-3 text-right font-semibold">{formatMoney(row.totalBilled)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
