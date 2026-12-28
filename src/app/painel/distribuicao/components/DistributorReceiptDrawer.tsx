'use client';

import { Drawer } from '@/design-system/primitives/drawer';
import type { ReopenedRequestSummary } from '@/modules/equipment/server/equipment-receipt-reopen-service';
import type { EquipmentItemDto } from '../types';
import { InTransitSection } from './InTransitSection';

type Props = {
  readonly isOpen: boolean;
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onReceiptConfirmed: () => void;
  readonly onDispatchReopened?: (summary: ReopenedRequestSummary) => void;
};

export function DistributorReceiptDrawer({
  isOpen, inTransitStock, onClose, onReceiptConfirmed, onDispatchReopened,
}: Props) {
  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      title={`Conferência e Recebimento de Cargas (${inTransitStock.length})`}
      closeLabel="Fechar conferência de cargas"
    >
      <InTransitSection
        equipmentList={inTransitStock}
        onReceiptConfirmed={onReceiptConfirmed}
        onDispatchReopened={onDispatchReopened}
      />
    </Drawer>
  );
}
