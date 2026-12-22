'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { fulfillSuporteRequestAction } from '@/modules/equipment/server/suporte-dispatch-action';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { PendingDistributorOrder } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockInventoryItemDto } from '../stock-types';
import { DistributorOrderRowActions } from './DistributorOrderRowActions';
import { DistributorOrderSerialListForm } from './DistributorOrderSerialListForm';

type RowProps = {
  readonly order: PendingDistributorOrder<EquipmentRequestDto, StockInventoryItemDto>;
  readonly selectedSerials?: readonly string[];
  readonly claimedByOthers?: ReadonlySet<string>;
  readonly isBatchChecked?: boolean;
  readonly onToggleBatch?: () => void;
  readonly onToggleSerial?: (serial: string) => void;
  readonly onStockMutated?: () => void;
  readonly onOpenDemandTab?: () => void;
};

function formatKitBadgeText(request: EquipmentRequestDto): string | null {
  const origin = request.originRequest;
  if (!origin?.isKit) return null;
  const consumer = origin.consumerAccount ? ` (${origin.consumerAccount.name})` : '';
  return `Kit · ${origin.requesterOrg?.name ?? 'Integrador'}${consumer}`;
}

function formatFeedbackClass(ok: boolean): string {
  return ok
    ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
    : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]';
}

export function DistributorOrderDispatchRow({
  order, selectedSerials, claimedByOthers, isBatchChecked, onToggleBatch, onToggleSerial, onStockMutated, onOpenDemandTab,
}: RowProps) {
  const [localSerials, setLocalSerials] = useState<readonly string[]>(order.suggestedSerials);
  const [state, formAction, isPending] = useActionState(fulfillSuporteRequestAction, initialRequestActionState);
  const handledStateRef = useRef(state);
  const onStockMutatedRef = useRef(onStockMutated);
  onStockMutatedRef.current = onStockMutated;
  const activeSerials = selectedSerials ?? localSerials;

  useEffect(() => {
    if (!state.ok || handledStateRef.current === state) return;
    handledStateRef.current = state;
    onStockMutatedRef.current?.();
  }, [state]);

  const toggleSerial = (serial: string) => {
    if (onToggleSerial) return onToggleSerial(serial);
    setLocalSerials((prev) =>
      prev.includes(serial) ? prev.filter((entry) => entry !== serial) : prev.length >= order.remaining ? prev : [...prev, serial],
    );
  };

  const { request, remaining, availableStock } = order;
  const dispatchFormId = `dispatch-order-${request.id}`;
  const productLabel = `${request.product.code} — ${request.product.name}`;
  const metaLabel = `${new Date(request.createdAt).toLocaleDateString('pt-BR')}${request.notes ? ` · ${request.notes}` : ''}`;
  const kitLabel = formatKitBadgeText(request);

  return (
    <div className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-2.5 flex flex-col justify-between gap-2">
      <div className="flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {onToggleBatch && (
              <input type="checkbox" aria-label={`Incluir pedido ${request.requestCode} no lote`} checked={Boolean(isBatchChecked)} disabled={availableStock.length === 0 || isPending} onChange={onToggleBatch} className="shrink-0 rounded text-[var(--status-info-text)]" />
            )}
            <RequestCodeBadge code={request.requestCode} originCode={request.originRequest?.requestCode} />
          </div>
          <span className="shrink-0 rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-pending-text)]">Saldo: {remaining} un</span>
        </div>
        <p className="truncate text-xs font-bold text-[var(--color-text-primary)]" title={productLabel}>{productLabel}</p>
        {kitLabel && <p className="truncate text-[10px] font-semibold text-[var(--status-info-text)]" title={kitLabel}>{kitLabel}</p>}
        <p className="truncate text-[10px] text-[var(--color-text-secondary)]" title={metaLabel}>{metaLabel}</p>
        {state.message && <div className={`rounded px-2 py-1 text-[11px] font-semibold ${formatFeedbackClass(state.ok)}`}>{state.message}</div>}
        {availableStock.length === 0 ? (
          <div className="flex items-center justify-between gap-2 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-2 text-[11px] text-[var(--status-pending-text)]">
            <span>Sem unidades em EM_ESTOQUE.</span>
            {onOpenDemandTab && <button type="button" onClick={onOpenDemandTab} className="shrink-0 font-bold underline hover:opacity-80">Ver em Demanda &amp; Compras</button>}
          </div>
        ) : (
          <DistributorOrderSerialListForm formId={dispatchFormId} requestId={request.id} formAction={formAction} availableStock={availableStock} activeSerials={activeSerials} claimedByOthers={claimedByOthers} remaining={remaining} isPending={isPending} onToggleSerial={toggleSerial} />
        )}
      </div>
      <DistributorOrderRowActions requestId={request.id} dispatchFormId={availableStock.length > 0 ? dispatchFormId : undefined} availableCount={availableStock.length} reservedCount={order.reservedForThisOrderCount} selectedCount={activeSerials.length} remaining={remaining} isDispatchPending={isPending} />
    </div>
  );
}
