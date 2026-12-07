'use client';

import { useActionState, useEffect, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { partitionEquipmentRequests } from '@/modules/equipment/domain/request-partition-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import type { ResolveModalTarget } from './ResolveRequestModal';
import { RequestTableRow } from './RequestTableRow';
import { RequestTableHeader } from './RequestTableHeader';
import { DistributorRequestModals } from './DistributorRequestModals';
import { RequestHistorySection } from './RequestHistorySection';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators?: readonly IntegratorOptionDto[];
  readonly onOpenRequestSuporte?: (target: EquipmentRequestDto) => void;
};

export function DistributorRequestsCard({ requests, readyStock, integrators = [], onOpenRequestSuporte }: CardProps) {
  const [rejectState, rejectFormAction, isRejectPending] = useActionState(resolveEquipmentRequestAction, initialRequestActionState);
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [comboTarget, setComboTarget] = useState<EquipmentRequestDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ResolveModalTarget | null>(null);
  const { pending: pendingRequests, history: resolvedRequests } = partitionEquipmentRequests(requests);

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
            4. Solicitações de Remessa & Personalizações dos seus Integradores
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware e personalizações enviados por integradores da sua carteira regional.
          </p>
        </div>
        <span className="rounded bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-400 self-start sm:self-auto">
          {pendingRequests.length} Pedido(s) Pendente(s)
        </span>
      </div>

      {rejectState.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${rejectState.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{rejectState.message}</div>
      )}

      {pendingRequests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum pedido pendente de integradores no momento.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <RequestTableHeader />
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {pendingRequests.map((requestRecord) => {
                const matchingStockCount = readyStock.filter(
                  (eq) => eq.status === 'ESTOQUE_GESTOR' && (eq.product.id === requestRecord.product.id || eq.product.code === requestRecord.product.code),
                ).length;

                return (
                  <RequestTableRow
                    key={requestRecord.id}
                    requestRecord={requestRecord}
                    matchingStockCount={matchingStockCount}
                    onFulfill={setFulfillTarget}
                    onFulfillCombo={setComboTarget}
                    onReject={openReject}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <RequestHistorySection requests={resolvedRequests} />

      <DistributorRequestModals
        fulfillTarget={fulfillTarget}
        comboTarget={comboTarget}
        rejectTarget={rejectTarget}
        readyStock={readyStock}
        integrators={integrators}
        isRejectPending={isRejectPending}
        rejectFormAction={rejectFormAction}
        onOpenReject={openReject}
        onOpenRequestSuporte={onOpenRequestSuporte}
        onCloseFulfill={() => setFulfillTarget(null)}
        onCloseCombo={() => setComboTarget(null)}
        onCloseReject={() => setRejectTarget(null)}
      />
    </section>
  );
}
