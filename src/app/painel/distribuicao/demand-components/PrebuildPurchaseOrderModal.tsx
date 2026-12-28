'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Modal } from '@/design-system/primitives/modal';
import { groupShortagesBySupplier } from '@/modules/equipment/domain/demand-consolidation-rules';
import type { DemandConsolidatedRowDto } from '@/modules/equipment/server/demand-consolidation-types';
import { createPurchaseOrderAction } from '@/modules/equipment/server/purchase-order-action';

type Props = { readonly rows: readonly DemandConsolidatedRowDto[]; readonly onClose: () => void; readonly onCreated: () => void };

export function PrebuildPurchaseOrderModal({ rows, onClose, onCreated }: Props) {
  const groups = groupShortagesBySupplier(rows);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const row of rows) {
      if (row.shortageQuantity > 0) initial[row.productId] = row.shortageQuantity;
    }
    return initial;
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submitSupplierGroup = (supplierId: string, productIds: readonly string[]) => {
    const lines = productIds
      .map((productId) => ({ productId, quantity: Math.max(0, Math.trunc(quantities[productId] ?? 0)) }))
      .filter((line) => line.quantity > 0);
    if (lines.length === 0) {
      setError('Informe ao menos uma quantidade maior que zero.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await createPurchaseOrderAction({ supplierId, lines });
      if (!res.ok) { setError(res.message); return; }
      onCreated();
    });
  };

  return (
    <Modal isOpen onClose={() => !isPending && onClose()} confirmOnDismiss={groups.length > 0} size="2xl" title="Pré-montar pedidos por fornecedor">
      {error && (
        <div role="alert" className="mb-3 rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-2 text-xs text-[var(--status-danger-text)]">
          {error}
        </div>
      )}
      {groups.length === 0 ? (
        <p className="text-xs text-[var(--color-text-secondary)]">Não há produtos em falta no momento.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <div key={group.supplierId ?? 'UNASSIGNED'} className="rounded border border-[var(--color-border-subtle)] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--color-text-primary)]">{group.supplierName}</span>
                {group.supplierId ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    aria-busy={isPending}
                    onClick={() => submitSupplierGroup(group.supplierId as string, group.lines.map((line) => line.productId))}
                  >
                    Gerar pedido ({group.lines.length})
                  </Button>
                ) : (
                  <span className="text-xs font-semibold text-[var(--status-pending-text)]">
                    Vincule um fornecedor em Configurações
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {group.lines.map((line) => (
                  <label key={line.productId} className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[var(--color-text-secondary)]">{line.productCode} — {line.productName} (falta {line.shortageQuantity})</span>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={quantities[line.productId] ?? line.shortageQuantity}
                      onChange={(ev) => setQuantities((prev) => ({ ...prev, [line.productId]: Number(ev.target.value) }))}
                      className="w-20 rounded border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-1 text-right text-xs tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
