'use client';

import type {
  SimulatorCatalogProduct,
  SimulatorTermMonths,
} from '@/modules/billing/domain/executive-catalog-simulation-types';
import { formatCurrencyBrl } from './executive-format';
import { Heading } from '@/design-system/typography/heading';

export function SimulatorCatalogTable({
  catalog,
  termMonths,
  volumesByProductId,
  onVolumeChange,
}: {
  readonly catalog: readonly SimulatorCatalogProduct[];
  readonly termMonths: SimulatorTermMonths;
  readonly volumesByProductId: Readonly<Record<string, number>>;
  readonly onVolumeChange: (productId: string, qty: number) => void;
}) {
  if (catalog.length === 0) {
    return (
      <section className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 text-center text-sm text-[var(--text-muted)]">
        Nenhum equipamento em comodato ou serviço ativo encontrado no catálogo.
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <div>
        <Heading as="h2" variant="section">Volume mensal por produto do catálogo</Heading>
        <p className="text-xs text-[var(--text-muted)]">
          Valores carregados do catálogo ({termMonths} meses): ajuste apenas quantas unidades entram por mês.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
              <th className="py-2 pr-3">Produto</th>
              <th className="py-2 pr-3">Tipo</th>
              <th className="py-2 pr-3 text-right">Cobrado / mês</th>
              <th className="py-2 pr-3 text-right">A pagar / mês</th>
              <th className="py-2 pr-3 text-right">Líquido SUPORTE / mês</th>
              <th className="py-2 text-right">Novos / mês</th>
            </tr>
          </thead>
          <tbody>
            {catalog.map((product) => {
              const pricing = product.pricingByTerm[termMonths];
              const netMonthly = pricing.monthlyCharge - pricing.monthlyPayable;
              const volume = volumesByProductId[product.id] ?? 0;
              return (
                <tr key={product.id} className="border-b border-[var(--border-subtle)] last:border-b-0">
                  <td className="py-2 pr-3">
                    <span className="font-medium text-[var(--text-primary)]">{product.name}</span>
                    <span className="ml-2 font-mono text-xs text-[var(--text-muted)]">{product.code}</span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-[var(--text-secondary)]">
                    {product.kind === 'equipamento' ? 'Comodato' : 'Serviço'}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-primary)]">
                    {formatCurrencyBrl(pricing.monthlyCharge)}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                    {formatCurrencyBrl(pricing.monthlyPayable)}
                  </td>
                  <td className={`py-2 pr-3 text-right font-mono text-xs font-semibold tabular-nums ${netMonthly < 0 ? 'text-[var(--status-danger-text)]' : 'text-[var(--accent-brand-text)]'}`}>
                    {formatCurrencyBrl(netMonthly)}
                  </td>
                  <td className="py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Volume mensal de ${product.name}`}
                      value={volume}
                      onChange={(event) => onVolumeChange(product.id, Number(event.target.value) || 0)}
                      className="w-20 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-inset)] px-2 py-1 text-right font-mono text-xs tabular-nums text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
