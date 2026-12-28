'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import {
  computeSuporteDispatchSummary,
  matchesSuporteDispatchFilters,
  type DispatchRecipientFilter,
  type DispatchShipmentStatus,
} from '@/modules/equipment/domain/suporte-dispatch-status-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import { ResolveRequestModal, type ResolveModalTarget } from '@/app/painel/distribuicao/components/ResolveRequestModal';
import type { StockInventoryItemDto } from '../stock-types';
import { FulfillSuporteRequestModal } from './FulfillSuporteRequestModal';
import { SuporteDispatchFilterBar } from './SuporteDispatchFilterBar';
import { SuporteDispatchSummaryBar } from './SuporteDispatchSummaryBar';
import { SuporteDispatchTable } from './SuporteDispatchTable';
import { Heading } from '@/design-system/typography/heading';

export function SuporteRequestsCard({
  requests,
  inventory,
  onStockMutated,
}: {
  readonly requests: readonly EquipmentRequestDto[];
  readonly inventory: readonly StockInventoryItemDto[];
  readonly onStockMutated?: () => void;
}) {
  const [state, formAction, isPending] = useActionState(resolveEquipmentRequestAction, initialRequestActionState);
  const [resolveTarget, setResolveTarget] = useState<ResolveModalTarget | null>(null);
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [shipmentStatus, setShipmentStatus] = useState<'ALL' | DispatchShipmentStatus>('ALL');
  const [recipientType, setRecipientType] = useState<DispatchRecipientFilter>('ALL');
  const [periodDays, setPeriodDays] = useState(0);
  const [withoutInvoiceOnly, setWithoutInvoiceOnly] = useState(false);

  const summary = useMemo(() => computeSuporteDispatchSummary(requests), [requests]);
  const visibleRequests = useMemo(
    () => requests.filter((req) => matchesSuporteDispatchFilters(req, { searchQuery, shipmentStatus, recipientType, periodDays, withoutInvoiceOnly })),
    [requests, searchQuery, shipmentStatus, recipientType, periodDays, withoutInvoiceOnly],
  );

  useEffect(() => {
    if (state.ok) setResolveTarget(null);
  }, [state]);

  const handleReject = (req: EquipmentRequestDto) => {
    setResolveTarget({
      id: req.id,
      status: 'RECUSADO',
      requesterName: req.requesterOrg?.name ?? 'Integrador',
      productName: req.product.name,
      quantity: Math.max(0, req.quantity - (req._count?.fulfillments ?? 0)),
    });
  };

  const clearFilters = () => {
    setSearchQuery(''); setShipmentStatus('ALL'); setRecipientType('ALL'); setPeriodDays(0); setWithoutInvoiceOnly(false);
  };
  const hasFilters = Boolean(searchQuery || shipmentStatus !== 'ALL' || recipientType !== 'ALL' || periodDays > 0 || withoutInvoiceOnly);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6">
      <div className="mb-4">
        <Heading as="h2" variant="section" className="font-bold">
          Controle Final de Solicitações e Expedição
        </Heading>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Rastreio de destino final, S/Ns enviados, NF de remessa, status de entrega e comodato (M4).
        </p>
      </div>

      <SuporteDispatchSummaryBar
        summary={summary}
        shipmentStatus={shipmentStatus}
        withoutInvoiceOnly={withoutInvoiceOnly}
        onSelectPreset={(nextStatus, nextNoNf) => { setShipmentStatus(nextStatus); setWithoutInvoiceOnly(nextNoNf); }}
      />
      <SuporteDispatchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        shipmentStatus={shipmentStatus}
        onStatusChange={(status) => { setShipmentStatus(status); setWithoutInvoiceOnly(false); }}
        recipientType={recipientType}
        onRecipientChange={setRecipientType}
        periodDays={periodDays}
        onPeriodChange={setPeriodDays}
        onClear={clearFilters}
        hasFilters={hasFilters}
      />

      {state.message && state.ok && (
        <div className="mb-4 rounded p-3 text-xs font-semibold bg-[var(--status-active-surface)] text-[var(--status-active-text)]">{state.message}</div>
      )}

      <SuporteDispatchTable requests={visibleRequests} onFulfill={setFulfillTarget} onReject={handleReject} />

      {fulfillTarget && (
        <FulfillSuporteRequestModal target={fulfillTarget} inventory={inventory} onClose={() => setFulfillTarget(null)} onDispatched={onStockMutated} />
      )}
      {resolveTarget && (
        <ResolveRequestModal target={resolveTarget} onClose={() => setResolveTarget(null)} formAction={formAction} isPending={isPending} errorMessage={!state.ok ? state.message : null} />
      )}
    </section>
  );
}
