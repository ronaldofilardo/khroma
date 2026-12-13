'use client';

import type { GestorRegionalTraceSummaryDto } from '@/modules/equipment/server/equipment-gestor-trace-read';

type CardProps = {
  readonly trace: GestorRegionalTraceSummaryDto;
};

export function RegionalFleetFunnelCard({ trace }: CardProps) {
  const installedPercent = trace.totalRegionalFleet > 0
    ? Math.round((trace.installedCount / trace.totalRegionalFleet) * 100)
    : 0;

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-overlay)] p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[var(--border-subtle)] gap-2">
        <div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Funil de Rastreabilidade da Frota Regional
          </h2>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Visão 360 do ciclo de vida físico dos hardwares sob gestão da regional.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--text-secondary)]">Taxa em Campo:</span>
          <span className="rounded-full bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2.5 py-0.5 text-xs font-bold text-[var(--status-active-text)]">
            {installedPercent}% ativo
          </span>
          <span className="rounded-full bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-2.5 py-0.5 text-xs font-bold text-[var(--text-secondary)]">
            Total: {trace.totalRegionalFleet} un.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3.5">
        <div className="rounded-xl border border-[var(--border-strong)] bg-gradient-to-b from-[var(--accent-brand)] to-[var(--accent-brand)] p-3.5 shadow-sm hover:border-[var(--border-strong)] transition-colors">
          <div className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider">
            1. Estoque Distribuidor
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--text-inverse)] mt-1 font-mono tracking-tight">
            {trace.inDistributorStockCount}
          </div>
          <div className="text-[11px] font-medium text-[var(--color-text-muted)] mt-0.5">Prontos p/ remessa</div>
        </div>

        <div className="rounded-xl border border-[var(--status-pending-border)] bg-gradient-to-b from-[var(--status-pending-text)]/[0.08] to-[var(--accent-brand)] p-3.5 shadow-sm hover:border-[var(--status-pending-border)] transition-colors">
          <div className="text-[10px] font-bold text-[var(--status-pending-text)] uppercase tracking-wider">
            2. Cargas em Trânsito
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--status-pending-text)] mt-1 font-mono tracking-tight">
            {trace.inTransitCount}
          </div>
          <div className="text-[11px] font-medium text-[var(--status-pending-text)] mt-0.5">A caminho</div>
        </div>

        <div className="rounded-xl border border-[var(--status-info-border)] bg-gradient-to-b from-[var(--accent-brand)]/[0.08] to-[var(--accent-brand)] p-3.5 shadow-sm hover:border-[var(--status-info-border)] transition-colors">
          <div className="text-[10px] font-bold text-[var(--status-info-text)] uppercase tracking-wider">
            3. Consignado Parceiros
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--status-info-text)] mt-1 font-mono tracking-tight">
            {trace.consignedWithIntegratorsCount}
          </div>
          <div className="text-[11px] font-medium text-[var(--status-info-text)] mt-0.5">Com integradores</div>
        </div>

        <div className="rounded-xl border border-[var(--status-active-border)] bg-gradient-to-b from-[var(--accent-brand)]/[0.08] to-[var(--accent-brand)] p-3.5 shadow-sm hover:border-[var(--status-active-border)] transition-colors">
          <div className="text-[10px] font-bold text-[var(--status-active-text)] uppercase tracking-wider">
            4. Instalado no Cliente
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[var(--status-active-text)] mt-1 font-mono tracking-tight">
            {trace.installedCount}
          </div>
          <div className="text-[11px] font-medium text-[var(--status-active-text)] mt-0.5">Gerando receita</div>
        </div>
      </div>
    </div>
  );
}
