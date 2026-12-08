'use client';

import type { FC } from 'react';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { AssignSerialModal } from './AssignSerialModal';
import { RequestShipmentModal } from './RequestShipmentModal';

interface AssetShipmentModalsProps {
  readonly assignAsset: AccountDto['items'][number] | null;
  readonly requestAsset: AccountDto['items'][number] | null;
  readonly routing: { readonly targetName: string } | null;
  readonly onCloseAssign: () => void;
  readonly onCloseRequest: () => void;
}

/** Modais de S/N do estoque e de solicitação de remessa para ativos em espera. */
export const AssetShipmentModals: FC<AssetShipmentModalsProps> = ({
  assignAsset,
  requestAsset,
  routing,
  onCloseAssign,
  onCloseRequest,
}) => (
  <>
    <AssignSerialModal asset={assignAsset} isOpen={assignAsset !== null} onClose={onCloseAssign} />
    <RequestShipmentModal asset={requestAsset} routing={routing} isOpen={requestAsset !== null} onClose={onCloseRequest} />
  </>
);
