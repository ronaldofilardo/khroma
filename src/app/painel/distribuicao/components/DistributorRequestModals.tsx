'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { FulfillRequestModal } from './FulfillRequestModal';
import { ResolveRequestModal, type ResolveModalTarget } from './ResolveRequestModal';
import { AssembleComboModal } from './AssembleComboModal';

type ModalsProps = {
  readonly fulfillTarget: EquipmentRequestDto | null;
  readonly comboTarget: EquipmentRequestDto | null;
  readonly rejectTarget: ResolveModalTarget | null;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly isRejectPending: boolean;
  readonly rejectFormAction: (formData: FormData) => void;
  readonly onOpenReject: (target: EquipmentRequestDto) => void;
  readonly onOpenRequestSuporte?: (target: EquipmentRequestDto) => void;
  readonly onCloseFulfill: () => void;
  readonly onCloseCombo: () => void;
  readonly onCloseReject: () => void;
};

export function DistributorRequestModals({
  fulfillTarget,
  comboTarget,
  rejectTarget,
  readyStock,
  integrators,
  isRejectPending,
  rejectFormAction,
  onOpenReject,
  onOpenRequestSuporte,
  onCloseFulfill,
  onCloseCombo,
  onCloseReject,
}: ModalsProps) {
  return (
    <>
      {fulfillTarget && (
        <FulfillRequestModal
          target={fulfillTarget}
          availableStock={readyStock}
          onClose={onCloseFulfill}
          onOpenReject={onOpenReject}
          onOpenRequestSuporte={onOpenRequestSuporte}
        />
      )}
      {rejectTarget && (
        <ResolveRequestModal
          target={rejectTarget}
          onClose={onCloseReject}
          formAction={rejectFormAction}
          isPending={isRejectPending}
        />
      )}
      {comboTarget && (
        <AssembleComboModal
          isOpen={true}
          onClose={onCloseCombo}
          readyStock={readyStock}
          integrators={integrators}
          initialIntegratorOrgId={comboTarget.requesterOrg?.id}
          initialRequestId={comboTarget.id}
          initialConsumerAccountId={comboTarget.consumerAccountId ?? undefined}
          initialConsumerName={comboTarget.consumerAccount?.name ?? undefined}
          requiredCamerasCount={comboTarget.comboCamerasCount ?? undefined}
        />
      )}
    </>
  );
}
