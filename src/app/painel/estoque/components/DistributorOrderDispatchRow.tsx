'use client';

import { useActionState, useState } from 'react';
import { fulfillSuporteRequestAction } from '@/modules/equipment/server/suporte-dispatch-action';
import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { PendingDistributorOrder } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { StockInventoryItemDto } from '../types';
import { DistributorOrderRowActions } from './DistributorOrderRowActions';
import { DistributorOrderSerialListForm } from './DistributorOrderSerialListForm';

type RowProps = {
  readonly order: PendingDistributorOrder<EquipmentRequestDto, StockInventoryItemDto>;
  readonly selectedSerials?: readonly string[];
  readonly claimedByOthers?: ReadonlySet<string>;
  readonly isBatchChecked?: boolean;
  readonly onToggleBatch?: () => void;
  readonly onToggleSerial?: (serial: string) => void;
};

export function DistributorOrderDispatchRow({
  order, selectedSerials, claimedByOthers, isBatchChecked, onToggleBatch, onToggleSerial,
}: RowProps) {
  const [localSerials, setLocalSerials] = useState<readonly string[]>(order.suggestedSerials);
  const [state, formAction, isPending] = useActionState(fulfillSuporteRequestAction, initialRequestActionState);
  const activeSerials = selectedSerials ?? localSerials;

  const toggleSerial = (serial: string) => {
    if (onToggleSerial) return onToggleSerial(serial);
    setLocalSerials((prev) =>
      prev.includes(serial) ? prev.filter((entry) => entry !== serial) : prev.length >= order.remaining ? prev : [...prev, serial],
    );
  };

  const { request, remaining, availableStock } = order;
  const dispatchFormId = `dispatch-order-${request.id}`;

  return (
    <div className="rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          {onToggleBatch && (
            <input
              type="checkbox"
              aria-label={`Incluir pedido ${request.requestCode} no lote`}
              checked={Boolean(isBatchChecked)}
              disabled={availableStock.length === 0 || isPending}
              onChange={onToggleBatch}
              className="mt-1 rounded text-indigo-600"
            />
          )}
          <div className="space-y-1">
            <RequestCodeBadge code={request.requestCode} originCode={request.originRequest?.requestCode} />
            <p className="text-xs font-bold text-[var(--color-text-primary)]">{request.product.code} — {request.product.name}</p>
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Solicitado em {new Date(request.createdAt).toLocaleDateString('pt-BR')}
              {request.notes ? ` · ${request.notes}` : ''}
            </p>
          </div>
        </div>
        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
          Saldo pendente: {remaining} un
        </span>
      </div>
      {state.message && (
        <div className={`rounded p-2.5 text-xs font-semibold ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
          {state.message}
        </div>
      )}
      {availableStock.length === 0 ? (
        <div className="rounded border border-amber-300/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          Sem unidades em EM_ESTOQUE no estoque central para {request.product.name}.
        </div>
      ) : (
        <DistributorOrderSerialListForm
          formId={dispatchFormId}
          requestId={request.id}
          formAction={formAction}
          availableStock={availableStock}
          activeSerials={activeSerials}
          claimedByOthers={claimedByOthers}
          remaining={remaining}
          isPending={isPending}
          onToggleSerial={toggleSerial}
        />
      )}
      <DistributorOrderRowActions
        requestId={request.id}
        dispatchFormId={availableStock.length > 0 ? dispatchFormId : undefined}
        availableCount={availableStock.length}
        selectedCount={activeSerials.length}
        remaining={remaining}
        isDispatchPending={isPending}
      />
    </div>
  );
}
