'use client';

import { useEffect, useState } from 'react';
import type { IntegratorPurposeFilter, IntegratorStatusFilter } from '@/modules/equipment/domain/integrator-request-filter-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import type { EquipmentRequestDto } from '../types';
import { buildIntegratorRequestSections } from '../build-integrator-requests-sections';
import { IntegratorRequestFilterBar } from './IntegratorRequestFilterBar';
import { IntegratorRequestSection } from './IntegratorRequestSection';
import { Heading } from '@/design-system/typography/heading';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly searchQuery: string;
  readonly onSearchChange: (value: string) => void;
  readonly highlightedRequestCode: string | null;
  readonly onNavigateToStock: (code: string) => void;
  readonly onOpenModal: () => void;
};

export function IntegratorRequestsCard({
  requests, routingInfo, searchQuery, onSearchChange, highlightedRequestCode, onNavigateToStock, onOpenModal,
}: CardProps) {
  const [statusFilter, setStatusFilter] = useState<IntegratorStatusFilter>('all');
  const [purposeFilter, setPurposeFilter] = useState<IntegratorPurposeFilter>('all');
  const [openExpanded, setOpenExpanded] = useState(true);
  const [historyExpanded, setHistoryExpanded] = useState(false);

  useEffect(() => {
    if (highlightedRequestCode) {
      setStatusFilter('all');
      setPurposeFilter('all');
    }
  }, [highlightedRequestCode]);

  const { counts, filteredCount, openCount, historyCount, openGroups, historyGroups, shouldAutoExpandHistory } =
    buildIntegratorRequestSections(requests, searchQuery, statusFilter, purposeFilter, highlightedRequestCode);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="section" className="font-bold">4. Solicitações de Remessa & Pedidos de Equipamentos</Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Peça novos equipamentos quando seu estoque estiver baixo. Destino atual: <strong>{routingInfo.targetName}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput value={searchQuery} onChange={onSearchChange} placeholder="Buscar por ID do Pedido, modelo ou cliente..." label="Buscar solicitações por ID do Pedido" />
          <button type="button" onClick={onOpenModal} className="rounded bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] transition-colors hover:bg-[var(--accent-brand-hover)]">
            + Solicitar Equipamentos / Kit
          </button>
        </div>
      </div>

      <IntegratorRequestFilterBar counts={counts} statusFilter={statusFilter} purposeFilter={purposeFilter} onStatusChange={setStatusFilter} onPurposeChange={setPurposeFilter} />

      {filteredCount === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          {requests.length === 0 ? 'Nenhuma solicitação de remessa realizada até o momento.' : 'Nenhuma solicitação encontrada para os filtros informados.'}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {openGroups.length > 0 && (
            <IntegratorRequestSection
              title="Em Aberto / Aguardando Atendimento"
              count={openCount}
              groups={openGroups}
              isExpanded={openExpanded}
              onToggleExpand={() => setOpenExpanded((prev) => !prev)}
              highlightedRequestCode={highlightedRequestCode}
              defaultTargetName={routingInfo.targetName}
              onNavigateToStock={onNavigateToStock}
            />
          )}
          {historyGroups.length > 0 && (
            <IntegratorRequestSection
              title="Histórico (Liberados / Encerrados)"
              count={historyCount}
              groups={historyGroups}
              isExpanded={historyExpanded || shouldAutoExpandHistory}
              onToggleExpand={() => setHistoryExpanded((prev) => !prev)}
              highlightedRequestCode={highlightedRequestCode}
              defaultTargetName={routingInfo.targetName}
              onNavigateToStock={onNavigateToStock}
            />
          )}
        </div>
      )}
    </section>
  );
}
