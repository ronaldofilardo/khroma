'use client';

import type { FC } from 'react';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import type { AccountCommercialTermsDto } from '@/app/painel/consumidores/margin-dto';
import { AssignSerialModal } from './AssignSerialModal';
import { RequestShipmentModal } from './RequestShipmentModal';

interface AssetShipmentModalsProps {
  readonly assignAsset: AccountDto['items'][number] | null;
  readonly requestAsset: AccountDto['items'][number] | null;
  readonly routing: { readonly targetName: string } | null;
  readonly dueDay?: number;
  readonly commercialTerms?: AccountCommercialTermsDto;
  readonly hasUnsavedTerms?: boolean;
  readonly onCloseAssign: () => void;
  readonly onCloseRequest: () => void;
}

/** Modais de S/N do estoque e de solicitação de remessa para ativos em espera. */
export const AssetShipmentModals: FC<AssetShipmentModalsProps> = ({
  assignAsset,
  requestAsset,
  routing,
  dueDay = 10,
  commercialTerms,
  hasUnsavedTerms = false,
  onCloseAssign,
  onCloseRequest,
}) => (
  <>
    <AssignSerialModal asset={assignAsset} isOpen={assignAsset !== null} onClose={onCloseAssign} />
    <RequestShipmentModal
      asset={requestAsset} routing={routing} dueDay={dueDay}
      commercialTerms={commercialTerms} hasUnsavedTerms={hasUnsavedTerms}
      isOpen={requestAsset !== null} onClose={onCloseRequest}
    />
  </>
);
