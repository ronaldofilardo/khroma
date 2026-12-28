'use client';

import { Drawer } from '@/design-system/primitives/drawer';
import type { EquipmentItemDto } from '../types';
import { IntegratorInTransitCard } from './IntegratorInTransitCard';

type Props = {
  readonly isOpen: boolean;
  readonly inTransitItems: readonly EquipmentItemDto[];
  readonly onClose: () => void;
  readonly onReceiptConfirmed: () => void;
};

export function IntegratorReceiptDrawer({ isOpen, inTransitItems, onClose, onReceiptConfirmed }: Props) {
  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      title={`Conferência e Recebimento de Remessas (${inTransitItems.length})`}
      closeLabel="Fechar conferência de remessas"
    >
      <IntegratorInTransitCard
        equipmentList={inTransitItems}
        onReceiptConfirmed={onReceiptConfirmed}
      />
    </Drawer>
  );
}
