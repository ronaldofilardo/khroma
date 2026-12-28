'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import type { DetectedReceiptLink } from '@/modules/contracts/domain/receipt-link';
import { confirmReceiptAction } from '@/modules/equipment/server/custody-actions';
import { initialCustodyActionState, type EquipmentItemDto } from '../types';
import { groupInTransitByBatch } from '../in-transit-grouping';
import { ConfirmBatchReceiptModal } from '@/app/painel/distribuicao/components/ConfirmBatchReceiptModal';
import { KitReceiptVerificationModal } from './KitReceiptVerificationModal';
import { ReceiptLinksConfirm } from './ReceiptLinksConfirm';
import { IntegratorInTransitBatchGroup } from './IntegratorInTransitBatchGroup';
import { Heading } from '@/design-system/typography/heading';

type SelectedBatchState = { readonly code: string; readonly records: EquipmentItemDto[] } | null;

export function IntegratorInTransitCard({
  equipmentList,
  onReceiptConfirmed,
}: {
  readonly equipmentList: readonly EquipmentItemDto[];
  readonly onReceiptConfirmed?: () => void;
}) {
  const inTransit = equipmentList.filter((equipment) => equipment.status === 'EM_TRANSITO_INTEGRADOR');
  const [state, formAction, isPending] = useActionState(confirmReceiptAction, initialCustodyActionState);
  const [selectedBatch, setSelectedBatch] = useState<SelectedBatchState>(null);
  const [selectedKit, setSelectedKit] = useState<EquipmentItemDto | null>(null);
  const [kitLinks, setKitLinks] = useState<readonly DetectedReceiptLink[]>([]);
  const lastHandledStateRef = useRef(state);

  useEffect(() => {
    if (!state.ok || lastHandledStateRef.current === state) return;
    lastHandledStateRef.current = state;
    setSelectedBatch(null);
    setSelectedKit(null);
    onReceiptConfirmed?.();
  }, [state, onReceiptConfirmed]);

  const batches = groupInTransitByBatch(inTransit);

  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6">
      <div className="mb-4">
        <Heading as="h2" variant="section" className="font-bold">Remessas em Trânsito</Heading>
        <p className="text-xs text-[var(--color-text-secondary)]">Equipamentos e kits despachados aguardando conferência física antes da entrada no estoque consignado.</p>
      </div>

      {state.message && (
        <div className={`mb-4 rounded p-3 text-xs font-semibold ${state.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
          {state.message}
        </div>
      )}

      {inTransit.length === 0 ? (
        <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-6 text-center text-xs text-[var(--color-text-muted)]">
          Nenhuma remessa em trânsito no momento. Todos os equipamentos despachados já estão em seu estoque consignado.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {Object.entries(batches).map(([batchCode, batchEquipments]) => (
            <IntegratorInTransitBatchGroup
              key={batchCode}
              batchCode={batchCode}
              batchEquipments={batchEquipments}
              onSelectBatch={(code, records) => setSelectedBatch({ code, records })}
              onOpenKitModal={setSelectedKit}
              formAction={formAction}
              isPending={isPending}
            />
          ))}
        </div>
      )}

      {selectedBatch && (
        <ConfirmBatchReceiptModal
          isOpen={Boolean(selectedBatch)}
          onClose={() => setSelectedBatch(null)}
          batchCode={selectedBatch.code}
          equipmentRecords={selectedBatch.records}
          stage="INTEGRADOR"
          isPending={isPending}
          formAction={formAction}
          errorMessage={!state.ok ? state.message : null}
        />
      )}

      {selectedKit && (
        <KitReceiptVerificationModal
          isOpen={Boolean(selectedKit)}
          onClose={() => setSelectedKit(null)}
          onSuccess={onReceiptConfirmed}
          onLinksDetected={setKitLinks}
          parentEquipment={selectedKit}
        />
      )}

      <ReceiptLinksConfirm
        links={kitLinks.length > 0 ? kitLinks : (state.links ?? [])}
        onSuccess={() => { setKitLinks([]); onReceiptConfirmed?.(); }}
      />
    </section>
  );
}
