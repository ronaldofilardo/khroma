'use client';

import { useEffect, useMemo, useState } from 'react';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { PendingDistributorOrder } from '@/modules/equipment/domain/distributor-dispatch-rules';
import type { BatchDispatchEntry } from '@/modules/equipment/domain/batch-dispatch-rules';
import type { StockInventoryItemDto } from '../stock-types';

type OrderRecord = PendingDistributorOrder<EquipmentRequestDto, StockInventoryItemDto>;

function buildInitialSelections(orders: readonly OrderRecord[]) {
  const claimed = new Set<string>();
  const serialsByRequest: Record<string, string[]> = {};
  const checked: Record<string, boolean> = {};

  for (const order of orders) {
    const picked: string[] = [];
    const prioritized = [
      ...order.availableStock.filter((unit) => order.suggestedSerials.includes(unit.serialNumber)),
      ...order.availableStock.filter((unit) => !order.suggestedSerials.includes(unit.serialNumber)),
    ];
    for (const unit of prioritized) {
      if (picked.length >= order.remaining) break;
      if (claimed.has(unit.serialNumber)) continue;
      picked.push(unit.serialNumber);
      claimed.add(unit.serialNumber);
    }
    serialsByRequest[order.request.id] = picked;
    checked[order.request.id] = picked.length > 0;
  }
  return { serialsByRequest, checked };
}

export function useBatchDispatchSelection(orders: readonly OrderRecord[]) {
  const initial = useMemo(() => buildInitialSelections(orders), [orders]);
  const [serialsByRequest, setSerialsByRequest] = useState<Record<string, string[]>>(
    () => initial.serialsByRequest,
  );
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => initial.checked);

  useEffect(() => {
    setSerialsByRequest(initial.serialsByRequest);
    setCheckedIds(initial.checked);
  }, [initial]);

  const toggleSerial = (requestId: string, serial: string, remaining: number) => {
    setSerialsByRequest((prev) => {
      const current = prev[requestId] ?? [];
      if (current.includes(serial)) {
        return { ...prev, [requestId]: current.filter((entry) => entry !== serial) };
      }
      if (current.length >= remaining) return prev;
      return { ...prev, [requestId]: [...current, serial] };
    });
  };

  const toggleBatchCheck = (requestId: string) => {
    setCheckedIds((prev) => ({ ...prev, [requestId]: !prev[requestId] }));
  };

  const getClaimedByOthers = (requestId: string): ReadonlySet<string> => {
    const claimed = new Set<string>();
    for (const [id, serials] of Object.entries(serialsByRequest)) {
      if (id === requestId) continue;
      for (const serial of serials) claimed.add(serial);
    }
    return claimed;
  };

  const batchEntries: BatchDispatchEntry[] = orders
    .filter((order) => checkedIds[order.request.id] && (serialsByRequest[order.request.id]?.length ?? 0) > 0)
    .map((order) => ({
      requestId: order.request.id,
      serialNumbers: serialsByRequest[order.request.id] ?? [],
    }));

  return { serialsByRequest, checkedIds, toggleSerial, toggleBatchCheck, getClaimedByOthers, batchEntries };
}
