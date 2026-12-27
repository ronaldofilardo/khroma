'use client';

import type { SimulatorCatalogProduct } from '@/modules/billing/domain/executive-catalog-simulation-types';
import { useCatalogSimulator } from '../hooks/use-catalog-simulator';
import { formatCurrencyBrl } from './executive-format';
import { SimulatorCatalogTable } from './simulator-catalog-table';
import { SimulatorJCurveChart } from './simulator-jcurve-chart';
import { SimulatorRiskBar } from './simulator-risk-bar';

export function MonthlySimulatorPanel({
  catalog,
}: {
  readonly catalog: readonly SimulatorCatalogProduct[];
}) {
  const sim = useCatalogSimulator(catalog);

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-[var(--radius-sm)] border border-[var(--accent-trust-border)] bg-[var(--accent-trust-subtle)] px-4 py-2 text-xs text-[var(--accent-trust)]">
        Projeção baseada nos valores reais do catálogo de comodato e serviços — não altera faturamento nem dados reais.
      </p>

      <SimulatorRiskBar
        scenario={sim.scenario}
        termMonths={sim.termMonths}
        delinquencyPercent={sim.delinquencyPercent}
        monthlyChurnPercent={sim.monthlyChurnPercent}
        taxPercent={sim.taxPercent}
        onSelectScenario={sim.applyScenario}
        onSelectTerm={sim.setTermMonths}
        onDelinquencyChange={sim.setDelinquencyPercent}
        onChurnChange={sim.setMonthlyChurnPercent}
        onTaxChange={sim.setTaxPercent}
      />

      <section aria-label="Resumo da simulação" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Caixa necessário no pico</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--accent-trust)]">
            {formatCurrencyBrl(sim.summary.peakWorkingCapitalNeeded)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Maior vale no mês {sim.summary.peakWorkingCapitalMonth || '—'}.</p>
        </article>
        <article className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Payback do lote</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
            {sim.summary.unitPaybackMonths !== null ? `${sim.summary.unitPaybackMonths} meses` : 'Sem payback'}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Retorno do hardware do mix escolhido.</p>
        </article>
        <article className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Empate do caixa (Break-even)</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--status-active-text)]">
            {sim.summary.breakEvenMonth !== null ? `Mês ${sim.summary.breakEvenMonth}` : 'Após horizonte'}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Quando o acumulado vira positivo.</p>
        </article>
        <article className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Receita mensal final</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--accent-brand-text)]">
            {formatCurrencyBrl(sim.summary.finalMonthlyRevenue)}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{sim.summary.finalActiveUnits} unidades ativas.</p>
        </article>
      </section>

      <SimulatorJCurveChart summary={sim.summary} />
      <SimulatorCatalogTable
        catalog={catalog}
        termMonths={sim.termMonths}
        volumesByProductId={sim.volumesByProductId}
        onVolumeChange={sim.setProductVolume}
      />
    </div>
  );
}
