'use client';

import { useState } from 'react';
import type { GestorPortfolioHealthDto } from '@/modules/billing/server/gestor-health-read-service';
import { GestorHealthTable } from '@/app/painel/components/gestor-health-table';
import { formatUpdatedAtPtBr } from '@/app/painel/components/gestor-health-semaphore-badge';
import { SaudeClientesTable } from './saude-clientes-table';

type ActiveTab = 'integradores' | 'clientes';

function filterIntegrators(
  rows: GestorPortfolioHealthDto['integrators'],
  filtro: string | undefined,
  integradorId: string | undefined,
) {
  const scoped = integradorId ? rows.filter((row) => row.integratorId === integradorId) : rows;
  if (filtro === 'fechamento_atrasado') return scoped.filter((row) => row.closingStatus === 'ATRASADO');
  if (filtro === 'asaas_atencao') {
    return scoped.filter(
      (row) => row.connectionState === 'HABILITADO_NAO_CONECTADO' || row.connectionState === 'ERRO_CONEXAO',
    );
  }
  return scoped;
}

function filterConsumers(
  rows: GestorPortfolioHealthDto['consumersInAttention'],
  filtro: string | undefined,
  faixa: string | undefined,
  integradorId: string | undefined,
) {
  const scoped = integradorId ? rows.filter((row) => row.integratorId === integradorId) : rows;
  const byFilter = filtro === 'atraso_30_mais' ? scoped.filter((row) => row.overdueBucket !== 'ATRASO_1_30') : scoped;
  if (faixa === '1_30') return byFilter.filter((row) => row.overdueBucket === 'ATRASO_1_30');
  if (faixa === '31_60') return byFilter.filter((row) => row.overdueBucket === 'ATRASO_31_60');
  if (faixa === '60_mais') return byFilter.filter((row) => row.overdueBucket === 'ATRASO_60_MAIS');
  return byFilter;
}

export function SaudeFinanceiraTabs({
  health,
  initialTab,
  filtro,
  faixa,
  integradorId,
}: {
  readonly health: GestorPortfolioHealthDto;
  readonly initialTab: ActiveTab;
  readonly filtro?: string;
  readonly faixa?: string;
  readonly integradorId?: string;
}) {
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);
  const integrators = filterIntegrators(health.integrators, filtro, integradorId);
  const consumers = filterConsumers(health.consumersInAttention, filtro, faixa, integradorId);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
        <span>
          Os dados dependem do webhook e da revisão feita pelo integrador (o gestor não dispara revisão).
        </span>
        <strong className="tabular-nums text-[var(--text-primary)]">
          Atualizado em {formatUpdatedAtPtBr(health.updatedAtIso)}
        </strong>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('integradores')}
          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
            activeTab === 'integradores'
              ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
              : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          Integradores ({integrators.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('clientes')}
          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
            activeTab === 'clientes'
              ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
              : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          Clientes em atenção ({consumers.length})
        </button>
      </div>

      {activeTab === 'integradores' ? (
        <GestorHealthTable integrators={integrators} initialOnlyAttention={filtro === 'atencao'} />
      ) : (
        <SaudeClientesTable consumers={consumers} />
      )}
    </div>
  );
}
