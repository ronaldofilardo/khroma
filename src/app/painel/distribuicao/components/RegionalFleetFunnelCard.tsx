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
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
            {installedPercent}% ativo
          </span>
          <span className="rounded-full bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs font-bold text-slate-200">
            Total: {trace.totalRegionalFleet} un.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3.5">
        <div className="rounded-xl border border-slate-700/60 bg-gradient-to-b from-slate-800/40 to-slate-900/80 p-3.5 shadow-sm hover:border-slate-600 transition-colors">
          <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
            1. Estoque Distribuidor
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1 font-mono tracking-tight">
            {trace.inDistributorStockCount}
          </div>
          <div className="text-[11px] font-medium text-slate-400 mt-0.5">Prontos p/ remessa</div>
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-b from-amber-500/[0.08] to-slate-900/80 p-3.5 shadow-sm hover:border-amber-500/50 transition-colors">
          <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
            2. Cargas em Trânsito
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-400 mt-1 font-mono tracking-tight">
            {trace.inTransitCount}
          </div>
          <div className="text-[11px] font-medium text-amber-300/80 mt-0.5">A caminho</div>
        </div>

        <div className="rounded-xl border border-blue-500/30 bg-gradient-to-b from-blue-500/[0.08] to-slate-900/80 p-3.5 shadow-sm hover:border-blue-500/50 transition-colors">
          <div className="text-[10px] font-bold text-blue-300 uppercase tracking-wider">
            3. Consignado Parceiros
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-blue-400 mt-1 font-mono tracking-tight">
            {trace.consignedWithIntegratorsCount}
          </div>
          <div className="text-[11px] font-medium text-blue-300/80 mt-0.5">Com integradores</div>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-b from-emerald-500/[0.08] to-slate-900/80 p-3.5 shadow-sm hover:border-emerald-500/50 transition-colors">
          <div className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
            4. Instalado no Cliente
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 mt-1 font-mono tracking-tight">
            {trace.installedCount}
          </div>
          <div className="text-[11px] font-medium text-emerald-300/80 mt-0.5">Gerando receita</div>
        </div>
      </div>
    </div>
  );
}
