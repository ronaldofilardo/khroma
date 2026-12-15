'use client';

import { useMemo, useState } from 'react';
import { isOpenIntegratorRequest } from '@/modules/equipment/domain/integrator-request-filter-rules';
import type { EquipmentRequestDto } from '../types';
import { IntegratorRequestsCard } from './IntegratorRequestsCard';
import { SoftwareLicensingNotice } from './SoftwareLicensingNotice';

type Props = {
  readonly requests: readonly EquipmentRequestDto[];
  readonly routingInfo: { readonly destination: string; readonly targetName: string };
  readonly initialOpen?: boolean;
  readonly highlightedRequestCode: string | null;
  readonly onFilterByRequestCode: (requestCode: string) => void;
  readonly onOpenRequestModal: () => void;
};

type PendingProductSummary = { readonly key: string; readonly label: string; readonly pendingQty: number };

function summarizePendingByProduct(openRequests: readonly EquipmentRequestDto[]): readonly PendingProductSummary[] {
  const map = new Map<string, PendingProductSummary>();
  for (const req of openRequests) {
    const fulfilled = req._count?.fulfillments ?? req.fulfillments?.length ?? 0;
    const pendingQty = Math.max(0, req.quantity - fulfilled);
    if (pendingQty === 0) continue;
    const prev = map.get(req.product.id);
    const label = `${req.product.code} — ${req.product.name}`;
    map.set(req.product.id, { key: req.product.id, label, pendingQty: (prev?.pendingQty ?? 0) + pendingQty });
  }
  return Array.from(map.values());
}

export function IntegratorOpenRequestsPanel({
  requests, routingInfo, initialOpen = false, highlightedRequestCode, onFilterByRequestCode, onOpenRequestModal,
}: Props) {
  const [isExpanded, setIsExpanded] = useState(initialOpen);
  const [searchQuery, setSearchQuery] = useState('');

  const openRequests = useMemo(() => requests.filter(isOpenIntegratorRequest), [requests]);
  const pendingProducts = useMemo(() => summarizePendingByProduct(openRequests), [openRequests]);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex flex-wrap items-center gap-2 text-left text-xs font-bold text-[var(--color-text-primary)]"
        >
          <span>{isExpanded ? '▾' : '▸'} Pedidos de Remessa</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            openRequests.length > 0
              ? 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] border border-[var(--status-pending-border)]'
              : 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]'
          }`}>
            {openRequests.length} em aberto · {requests.length} total
          </span>
          {!isExpanded && pendingProducts.length > 0 && (
            <span className="flex flex-wrap gap-1.5 font-normal text-[11px] text-[var(--color-text-secondary)]">
              {pendingProducts.slice(0, 4).map((prod) => (
                <span key={prod.key} className="rounded bg-[var(--color-surface-subtle)] px-2 py-0.5">
                  {prod.pendingQty}× {prod.label}
                </span>
              ))}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="text-[11px] font-semibold text-[var(--status-info-text)] hover:underline"
        >
          {isExpanded ? 'Recolher pedidos' : 'Ver pedidos'}
        </button>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-3 border-t border-[var(--color-border-subtle)] p-4">
          <SoftwareLicensingNotice />
          <IntegratorRequestsCard
            requests={requests}
            routingInfo={routingInfo}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            highlightedRequestCode={highlightedRequestCode}
            onNavigateToStock={onFilterByRequestCode}
            onOpenModal={onOpenRequestModal}
          />
        </div>
      )}
    </section>
  );
}
