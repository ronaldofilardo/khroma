'use client';

import { useState } from 'react';
import { partitionEquipmentRequests } from '@/modules/equipment/domain/request-partition-rules';
import { calculateMissingEscalations } from '@/modules/equipment/domain/distributor-shortage-rules';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { DistributorPendingRequestsTable } from './DistributorPendingRequestsTable';
import { EscalateMissingBanner } from './EscalateMissingBanner';
import { DistributorRequestModals } from './DistributorRequestModals';
import { DistributorRequestStatusPills, type RequestStatusTab } from './DistributorRequestStatusPills';
import { RequestHistorySection } from './RequestHistorySection';
import { useDistributorRequestModals } from './useDistributorRequestModals';
import { Heading } from '@/design-system/typography/heading';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[]; readonly readyStock: readonly EquipmentItemDto[];
  readonly inTransitStock?: readonly EquipmentItemDto[]; readonly integrators?: readonly IntegratorOptionDto[];
  readonly canEscalate?: boolean; readonly canFulfill?: boolean;
  readonly onOpenRequestSuporte?: (target: EquipmentRequestDto, missingQuantity?: number) => void;
  readonly onOperationSuccess?: () => void;
};

export function DistributorRequestsCard({
  requests, readyStock, inTransitStock = [], integrators = [],
  canEscalate = true, canFulfill = true, onOpenRequestSuporte, onOperationSuccess,
}: CardProps) {
  const modals = useDistributorRequestModals(onOperationSuccess);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusTab, setStatusTab] = useState<RequestStatusTab>('pending');
  const { pending: pendingRequests, escalated: escalatedRequests, history: resolvedRequests } = partitionEquipmentRequests(requests);
  const filteredPending = pendingRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const filteredEscalated = escalatedRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const filteredResolved = resolvedRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const shortage = calculateMissingEscalations(pendingRequests, [...readyStock, ...inTransitStock]);
  const escalateCallback = canEscalate ? onOpenRequestSuporte : undefined;
  const fulfillProps = canFulfill ? {
    onFulfill: modals.setFulfillTarget, onFulfillKit: modals.setKitTarget,
    onFulfillGroup: modals.setGroupFulfillTarget, onReject: modals.openReject,
  } : {};

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <Heading as="h2" variant="section" className="font-bold">Solicitações de Remessa & Kits dos seus Integradores</Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">Pedidos de hardware e kits enviados por integradores da sua carteira regional.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Buscar ID do Pedido, integrador ou produto..." label="Buscar solicitações de integradores por ID do Pedido" />
          <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
            {pendingRequests.length} Pedido(s) Pendente(s)
          </span>
        </div>
      </div>
      {modals.rejectState.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${modals.rejectState.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>{modals.rejectState.message}</div>
      )}
      <DistributorRequestStatusPills
        activeTab={statusTab} pendingCount={filteredPending.length}
        escalatedCount={filteredEscalated.length} historyCount={filteredResolved.length} onSelect={setStatusTab}
      />
      {statusTab === 'pending' && (
        <>
          {canEscalate && <EscalateMissingBanner missingOrders={shortage.missingOrders} totalMissingUnits={shortage.totalMissingUnits} />}
          <DistributorPendingRequestsTable pendingRequests={filteredPending} readyStock={readyStock} inTransitStock={inTransitStock} missingByRequestId={shortage.byRequestId} onEscalate={escalateCallback} {...fulfillProps} />
        </>
      )}
      {statusTab === 'escalated' && <RequestHistorySection requests={filteredEscalated} title="Aguardando Suporte Central" emptyMessage="Nenhum pedido aguardando o Suporte Central." />}
      {statusTab === 'history' && <RequestHistorySection requests={filteredResolved} />}
      <DistributorRequestModals
        fulfillTarget={modals.fulfillTarget} kitTarget={modals.kitTarget} rejectTarget={modals.rejectTarget} groupFulfillTarget={modals.groupFulfillTarget}
        readyStock={readyStock} inTransitStock={inTransitStock} integrators={integrators} isRejectPending={modals.isRejectPending}
        rejectFormAction={modals.rejectFormAction} rejectError={!modals.rejectState.ok ? modals.rejectState.message : null}
        onOpenReject={modals.openReject} onOpenRequestSuporte={escalateCallback} onOperationSuccess={onOperationSuccess}
        onCloseFulfill={() => modals.setFulfillTarget(null)} onCloseKit={() => modals.setKitTarget(null)}
        onCloseReject={() => modals.setRejectTarget(null)} onCloseGroupFulfill={() => modals.setGroupFulfillTarget(null)}
      />
    </section>
  );
}
