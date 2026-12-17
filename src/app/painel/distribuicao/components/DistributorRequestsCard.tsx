'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { partitionEquipmentRequests } from '@/modules/equipment/domain/request-partition-rules';
import { calculateMissingEscalations } from '@/modules/equipment/domain/distributor-shortage-rules';
import { matchesEquipmentRequestSearch } from '@/modules/equipment/domain/request-search-rules';
import { TableSearchInput } from '@/app/painel/components/TableSearchInput';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { DistributorPendingRequestsTable } from './DistributorPendingRequestsTable';
import { EscalateMissingBanner } from './EscalateMissingBanner';
import { DistributorRequestModals } from './DistributorRequestModals';
import { DistributorRequestStatusPills, type RequestStatusTab } from './DistributorRequestStatusPills';
import { RequestHistorySection } from './RequestHistorySection';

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
  const [rejectState, rejectFormAction, isRejectPending] = useActionState(resolveEquipmentRequestAction, initialRequestActionState);
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [kitTarget, setKitTarget] = useState<EquipmentRequestDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ResolveModalTarget | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusTab, setStatusTab] = useState<RequestStatusTab>('pending');
  const { pending: pendingRequests, escalated: escalatedRequests, history: resolvedRequests } = partitionEquipmentRequests(requests);
  const filteredPending = pendingRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const filteredEscalated = escalatedRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const filteredResolved = resolvedRequests.filter((req) => matchesEquipmentRequestSearch(req, searchQuery));
  const shortage = calculateMissingEscalations(pendingRequests, [...readyStock, ...inTransitStock]);
  const escalateCallback = canEscalate ? onOpenRequestSuporte : undefined;

  const lastHandledRejectRef = useRef(rejectState);

  useEffect(() => {
    if (!rejectState.ok || lastHandledRejectRef.current === rejectState) return;
    lastHandledRejectRef.current = rejectState;
    setRejectTarget(null);
    onOperationSuccess?.();
  }, [rejectState, onOperationSuccess]);

  const openReject = (req: EquipmentRequestDto) => setRejectTarget({
    id: req.id, status: 'RECUSADO', requesterName: req.requesterOrg?.name ?? 'Integrador',
    productName: req.product.name, quantity: req.quantity,
  });

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            Solicitações de Remessa & Kits dos seus Integradores
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware e kits enviados por integradores da sua carteira regional.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TableSearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Buscar ID do Pedido, integrador ou produto..." label="Buscar solicitações de integradores por ID do Pedido" />
          <span className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
            {pendingRequests.length} Pedido(s) Pendente(s)
          </span>
        </div>
      </div>

      {rejectState.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${rejectState.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>{rejectState.message}</div>
      )}
      <DistributorRequestStatusPills
        activeTab={statusTab} pendingCount={filteredPending.length}
        escalatedCount={filteredEscalated.length} historyCount={filteredResolved.length} onSelect={setStatusTab}
      />

      {statusTab === 'pending' && (
        <>
          {canEscalate && <EscalateMissingBanner missingOrders={shortage.missingOrders} totalMissingUnits={shortage.totalMissingUnits} />}
          <DistributorPendingRequestsTable
            pendingRequests={filteredPending} readyStock={readyStock} missingByRequestId={shortage.byRequestId}
            onFulfill={canFulfill ? setFulfillTarget : undefined} onFulfillKit={canFulfill ? setKitTarget : undefined}
            onReject={openReject} onEscalate={escalateCallback}
          />
        </>
      )}
      {statusTab === 'escalated' && (
        <RequestHistorySection requests={filteredEscalated} title="Aguardando Suporte Central" emptyMessage="Nenhum pedido aguardando o Suporte Central." />
      )}
      {statusTab === 'history' && <RequestHistorySection requests={filteredResolved} />}

      <DistributorRequestModals
        fulfillTarget={fulfillTarget} kitTarget={kitTarget} rejectTarget={rejectTarget}
        readyStock={readyStock} integrators={integrators} isRejectPending={isRejectPending}
        rejectFormAction={rejectFormAction} rejectError={!rejectState.ok ? rejectState.message : null}
        onOpenReject={openReject} onOpenRequestSuporte={escalateCallback} onOperationSuccess={onOperationSuccess}
        onCloseFulfill={() => setFulfillTarget(null)} onCloseKit={() => setKitTarget(null)} onCloseReject={() => setRejectTarget(null)}
      />
    </section>
  );
}
