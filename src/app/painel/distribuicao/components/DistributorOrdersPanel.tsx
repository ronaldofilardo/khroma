'use client';

import { useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { DistributorMyRequestsCard } from './DistributorMyRequestsCard';
import { DistributorRequestsCard } from './DistributorRequestsCard';

type Props = {
  readonly receivedRequests: readonly EquipmentRequestDto[];
  readonly sentRequests: readonly EquipmentRequestDto[];
  readonly readyStock: readonly EquipmentItemDto[];
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly canEscalate: boolean;
  readonly canFulfill: boolean;
  readonly initialOpen?: boolean;
  readonly onEscalateToSuporte: (target: EquipmentRequestDto, missingQuantity?: number) => void;
  readonly onOpenNewSuporteRequest: () => void;
  readonly onOperationSuccess: () => void;
};

export function DistributorOrdersPanel({
  receivedRequests, sentRequests, readyStock, inTransitStock, integrators,
  canEscalate, canFulfill, initialOpen = false, onEscalateToSuporte, onOpenNewSuporteRequest, onOperationSuccess,
}: Props) {
  const pendingReceivedCount = receivedRequests.filter((req) => req.status === 'PENDENTE').length;
  const openSentCount = sentRequests.filter((req) => req.status === 'PENDENTE').length;
  const [isExpanded, setIsExpanded] = useState(initialOpen || pendingReceivedCount > 0);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex flex-wrap items-center gap-2 text-left text-xs font-bold text-[var(--color-text-primary)]"
        >
          <span>{isExpanded ? '▾' : '▸'} Pedidos de Remessa & Cadeia de Escalonamento</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            pendingReceivedCount > 0
              ? 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] border border-[var(--status-pending-border)]'
              : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]'
          }`}>
            Recebidos: {pendingReceivedCount} pendente(s) / {receivedRequests.length}
          </span>
          <span className="rounded-full bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
            Enviados ao Suporte: {openSentCount} em aberto / {sentRequests.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="text-[11px] font-semibold text-[var(--status-info-text)] hover:underline"
        >
          {isExpanded ? 'Recolher pedidos' : 'Atender / Ver pedidos'}
        </button>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-4 border-t border-[var(--color-border-subtle)] p-4">
          <DistributorRequestsCard
            requests={receivedRequests}
            readyStock={readyStock}
            inTransitStock={inTransitStock}
            integrators={integrators}
            canEscalate={canEscalate}
            canFulfill={canFulfill}
            onOpenRequestSuporte={canEscalate ? onEscalateToSuporte : undefined}
            onOperationSuccess={onOperationSuccess}
          />
          <DistributorMyRequestsCard
            myRequests={sentRequests}
            canRequestSuporte={canEscalate}
            onOpenNewRequest={onOpenNewSuporteRequest}
          />
        </div>
      )}
    </section>
  );
}
