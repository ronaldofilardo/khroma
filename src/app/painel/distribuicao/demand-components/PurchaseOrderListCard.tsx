'use client';

import { useState, useTransition } from 'react';
import type { PurchaseOrderDto } from '@/modules/equipment/server/demand-consolidation-types';
import {
  cancelPurchaseOrderAction,
  createBatchFromPoLineAction,
  markPurchaseOrderSentAction,
} from '@/modules/equipment/server/purchase-order-action';
import { exportPurchaseOrderCsvAction } from '@/modules/equipment/server/purchase-order-export-action';
import { PO_STATUS_LABELS } from './purchase-order-labels';
import { Heading } from '@/design-system/typography/heading';

type Props = {
  readonly orders: readonly PurchaseOrderDto[];
  readonly onChanged: () => void;
};

function downloadCsvFile(fileName: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function PurchaseOrderListCard({ orders, onChanged }: Props) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const runAction = (fn: () => Promise<{ ok: boolean; message?: string }>, successText: string) => {
    setMessage(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) { setMessage({ ok: false, text: res.message ?? 'Erro na operação.' }); return; }
      setMessage({ ok: true, text: successText });
      onChanged();
    });
  };

  const handleExport = (orderId: string) => {
    setMessage(null);
    startTransition(async () => {
      const res = await exportPurchaseOrderCsvAction(orderId);
      if (!res.ok) { setMessage({ ok: false, text: res.message }); return; }
      downloadCsvFile(res.data.fileName, res.data.csvContent);
      setMessage({ ok: true, text: `Arquivo ${res.data.fileName} exportado (sem dados de clientes).` });
    });
  };

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4">
      <Heading as="h3" variant="card" className="mb-3">Pedidos ao Fornecedor ({orders.length})</Heading>
      {message && (
        <div role="status" className={`mb-3 rounded border p-2 text-xs ${message.ok ? 'border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {message.text}
        </div>
      )}
      {orders.length === 0 ? (
        <p className="text-xs text-[var(--color-text-muted)]">Nenhum pedido ao fornecedor cadastrado.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <div key={order.id} className="rounded border border-[var(--color-border-subtle)] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-[var(--color-text-primary)]">{order.code}</strong> · {order.supplierName}
                  <span className="ml-2 rounded bg-[var(--color-surface-subtle)] px-2 py-0.5 text-xs font-semibold">{PO_STATUS_LABELS[order.status] ?? order.status}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={isPending} onClick={() => handleExport(order.id)} className="rounded border border-[var(--color-border-subtle)] px-2.5 py-1 text-xs font-semibold">
                    Exportar CSV (sigiloso)
                  </button>
                  {order.status === 'RASCUNHO' && (
                    <button type="button" disabled={isPending} onClick={() => runAction(() => markPurchaseOrderSentAction(order.id), `Pedido ${order.code} marcado como enviado.`)} className="rounded bg-[var(--accent-brand)] px-2.5 py-1 text-xs font-bold text-white">
                      Marcar enviado
                    </button>
                  )}
                  {(order.status === 'RASCUNHO' || order.status === 'ENVIADO') && (
                    <button type="button" disabled={isPending} onClick={() => runAction(() => cancelPurchaseOrderAction(order.id), `Pedido ${order.code} cancelado.`)} className="rounded border border-[var(--status-danger-border)] px-2.5 py-1 text-xs font-semibold text-[var(--status-danger-text)]">
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-2 flex flex-col gap-1.5">
                {order.lines.map((line) => (
                  <div key={line.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[var(--color-surface-subtle)] px-2.5 py-1.5 text-xs">
                    <span>{line.productCode} — {line.productName}: <strong>{line.receivedQuantity}/{line.quantity}</strong> recebidos (previsto: {line.plannedCount}, reservado: {line.reservedCount})</span>
                    {order.status !== 'CANCELADO' && line.receivedQuantity < line.quantity && (
                      <button type="button" disabled={isPending} onClick={() => runAction(() => createBatchFromPoLineAction(line.id), `Lote criado para ${line.productCode}. Acesse o Scanner de Entrada.`)} className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2 py-0.5 font-semibold">
                        Gerar lote de entrada
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
