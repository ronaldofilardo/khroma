'use client';

import { useCallback, useState } from 'react';
import { listGestorHealthPageAction } from '@/modules/billing/server/gestor-health-paged-action';
import type {
  GestorHealthPageDto,
  GestorHealthTab,
} from '@/modules/billing/server/gestor-health-paged-read';
import { GestorHealthTable } from '@/app/painel/components/gestor-health-table';
import { formatUpdatedAtPtBr } from '@/app/painel/components/gestor-health-semaphore-badge';
import { SaudeClientesTable } from './saude-clientes-table';
import { SaudeFinanceiraPagination } from './saude-financeira-pagination';

export function SaudeFinanceiraTabs({
  initialPage,
  filtro,
  faixa,
  integradorId,
}: {
  readonly initialPage: GestorHealthPageDto;
  readonly filtro?: string;
  readonly faixa?: string;
  readonly integradorId?: string;
}) {
  const [pageData, setPageData] = useState<GestorHealthPageDto>(initialPage);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPage = useCallback(
    async (tab: GestorHealthTab, page: number) => {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await listGestorHealthPageAction({
        tab,
        page,
        pageSize: pageData.pageSize,
        filtro,
        faixa,
        integradorId,
      });
      setIsLoading(false);
      if (res.ok) setPageData(res.data);
      else setErrorMessage(res.message);
    },
    [pageData.pageSize, filtro, faixa, integradorId],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
        <span>
          Os dados dependem do webhook e da revisão feita pelo integrador (o gestor não dispara revisão).
        </span>
        <strong className="tabular-nums text-[var(--text-primary)]">
          Atualizado em {formatUpdatedAtPtBr(pageData.updatedAtIso)}
        </strong>
      </div>

      <div role="tablist" aria-label="Visões de saúde financeira" className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-2">
        <button type="button" role="tab" aria-selected={pageData.tab === 'integradores'} onClick={() => void loadPage('integradores', 1)}
          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${pageData.tab === 'integradores' ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'}`}>
          Integradores
        </button>
        <button type="button" role="tab" aria-selected={pageData.tab === 'clientes'} onClick={() => void loadPage('clientes', 1)}
          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${pageData.tab === 'clientes' ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]' : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'}`}>
          Clientes em atenção
        </button>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-xs text-[var(--status-danger-text)]">
          {errorMessage}
        </div>
      )}

      <div className={isLoading ? 'opacity-60 transition-opacity' : ''}>
        {pageData.tab === 'integradores' ? (
          <GestorHealthTable integrators={pageData.integrators} initialOnlyAttention={filtro === 'atencao'} />
        ) : (
          <SaudeClientesTable consumers={pageData.consumers} />
        )}
      </div>

      <SaudeFinanceiraPagination
        page={pageData.page}
        totalPages={pageData.totalPages}
        totalCount={pageData.totalCount}
        isLoading={isLoading}
        onChangePage={(nextPage) => void loadPage(pageData.tab, nextPage)}
      />
    </div>
  );
}
