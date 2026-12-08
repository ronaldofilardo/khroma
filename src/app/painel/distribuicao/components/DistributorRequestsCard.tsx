'use client';

import { useActionState, useEffect, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { partitionEquipmentRequests } from '@/modules/equipment/domain/request-partition-rules';
import { calculateMissingEscalations } from '@/modules/equipment/domain/distributor-shortage-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { DistributorPendingRequestsTable } from './DistributorPendingRequestsTable';
import { EscalateMissingBanner } from './EscalateMissingBanner';
import { DistributorRequestModals } from './DistributorRequestModals';
import { RequestHistorySection } from './RequestHistorySection';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators?: readonly IntegratorOptionDto[];
  readonly onOpenRequestSuporte?: (target: EquipmentRequestDto, missingQuantity?: number) => void;
};

export function DistributorRequestsCard({ requests, readyStock, integrators = [], onOpenRequestSuporte }: CardProps) {
  const [rejectState, rejectFormAction, isRejectPending] = useActionState(resolveEquipmentRequestAction, initialRequestActionState);
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [kitTarget, setKitTarget] = useState<EquipmentRequestDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ResolveModalTarget | null>(null);
  const { pending: pendingRequests, history: resolvedRequests } = partitionEquipmentRequests(requests);
  const shortage = calculateMissingEscalations(pendingRequests, readyStock);

  useEffect(() => {
    if (rejectState.ok) setRejectTarget(null);
  }, [rejectState]);

  const openReject = (req: EquipmentRequestDto) => setRejectTarget({
    id: req.id,
    status: 'RECUSADO',
    requesterName: req.requesterOrg?.name ?? 'Integrador',
    productName: req.product.name,
    quantity: req.quantity,
  });

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-sm">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">
            4. Solicitações de Remessa & Kits dos seus Integradores
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware e kits enviados por integradores da sua carteira regional.
          </p>
        </div>
        <span className="rounded bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-400 self-start sm:self-auto">
          {pendingRequests.length} Pedido(s) Pendente(s)
        </span>
      </div>

      {rejectState.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${rejectState.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{rejectState.message}</div>
      )}

      <EscalateMissingBanner
        missingOrders={shortage.missingOrders}
        totalMissingUnits={shortage.totalMissingUnits}
      />

      <DistributorPendingRequestsTable
        pendingRequests={pendingRequests}
        readyStock={readyStock}
        missingByRequestId={shortage.byRequestId}
        onFulfill={setFulfillTarget}
        onFulfillKit={setKitTarget}
        onReject={openReject}
        onEscalate={onOpenRequestSuporte}
      />

      <RequestHistorySection requests={resolvedRequests} />

      <DistributorRequestModals
        fulfillTarget={fulfillTarget}
        kitTarget={kitTarget}
        rejectTarget={rejectTarget}
        readyStock={readyStock}
        integrators={integrators}
        isRejectPending={isRejectPending}
        rejectFormAction={rejectFormAction}
        onOpenReject={openReject}
        onOpenRequestSuporte={onOpenRequestSuporte}
        onCloseFulfill={() => setFulfillTarget(null)}
        onCloseKit={() => setKitTarget(null)}
        onCloseReject={() => setRejectTarget(null)}
      />
    </section>
  );
}
