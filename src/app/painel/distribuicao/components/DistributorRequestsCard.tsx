'use client';

import { useActionState, useEffect, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto } from '../types';
import { ResolveRequestModal, type ResolveModalTarget } from './ResolveRequestModal';
import { FulfillRequestModal } from './FulfillRequestModal';
import { RequestTableRow } from './RequestTableRow';
import { RequestTableHeader } from './RequestTableHeader';

type CardProps = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly onOpenRequestSuporte?: (target: EquipmentRequestDto) => void;
};

export function DistributorRequestsCard({ requests, readyStock, onOpenRequestSuporte }: CardProps) {
  const [rejectState, rejectFormAction, isRejectPending] = useActionState(
    resolveEquipmentRequestAction,
    initialRequestActionState,
  );
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ResolveModalTarget | null>(null);
  const pendingRequests = requests.filter((req) => req.status === 'PENDENTE');

  useEffect(() => {
    if (rejectState.ok) {
      setRejectTarget(null);
    }
  }, [rejectState.ok]);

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
            4. Solicitações de Remessa Recebidas dos seus Integradores
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pedidos de hardware enviados por integradores da sua carteira regional aguardando despacho.
          </p>
        </div>
        <span className="rounded bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-1 text-xs font-bold text-indigo-400 self-start sm:self-auto">
          {pendingRequests.length} Pedido(s) Pendente(s)
        </span>
      </div>

      {rejectState.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${rejectState.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{rejectState.message}</div>
      )}

      {requests.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhum pedido de equipamento recebido de integradores no momento.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <RequestTableHeader />
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {requests.map((requestRecord) => {
                const matchingStockCount = readyStock.filter(
                  (equipment) => equipment.status === 'ESTOQUE_GESTOR' && (equipment.product.id === requestRecord.product.id || equipment.product.code === requestRecord.product.code),
                ).length;

                return (
                  <RequestTableRow
                    key={requestRecord.id}
                    requestRecord={requestRecord}
                    matchingStockCount={matchingStockCount}
                    onFulfill={setFulfillTarget}
                    onReject={openReject}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <FulfillRequestModal
        target={fulfillTarget}
        availableStock={readyStock}
        onClose={() => setFulfillTarget(null)}
        onOpenReject={openReject}
        onOpenRequestSuporte={onOpenRequestSuporte}
      />
      <ResolveRequestModal
        target={rejectTarget}
        onClose={() => setRejectTarget(null)}
        formAction={rejectFormAction}
        isPending={isRejectPending}
      />
    </section>
  );
}
