'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import type { EquipmentItemDto, IntegratorOptionDto } from '../types';
import { FulfillRequestModal } from './FulfillRequestModal';
import { FulfillKitGroupModal } from './FulfillKitGroupModal';
import { ResolveRequestModal, type ResolveModalTarget } from './ResolveRequestModal';
import { AssembleKitModal } from './AssembleKitModal';

type ModalsProps = {
  readonly fulfillTarget: EquipmentRequestDto | null;
  readonly kitTarget: EquipmentRequestDto | null;
  readonly rejectTarget: ResolveModalTarget | null;
  readonly groupFulfillTarget?: EquipmentRequestGroup<EquipmentRequestDto> | null;
  readonly readyStock: readonly EquipmentItemDto[];
  readonly inTransitStock?: readonly EquipmentItemDto[];
  readonly integrators: readonly IntegratorOptionDto[];
  readonly isRejectPending: boolean;
  readonly rejectFormAction: (formData: FormData) => void;
  readonly rejectError?: string | null;
  readonly onOpenReject: (target: EquipmentRequestDto) => void;
  readonly onOpenRequestSuporte?: (target: EquipmentRequestDto, missingQuantity?: number) => void;
  readonly onCloseFulfill: () => void;
  readonly onCloseKit: () => void;
  readonly onCloseReject: () => void;
  readonly onCloseGroupFulfill?: () => void;
  readonly onOperationSuccess?: () => void;
};

export function DistributorRequestModals({
  fulfillTarget, kitTarget, rejectTarget, groupFulfillTarget, readyStock, inTransitStock = [], integrators, isRejectPending,
  rejectFormAction, rejectError, onOpenReject, onOpenRequestSuporte,
  onCloseFulfill, onCloseKit, onCloseReject, onCloseGroupFulfill, onOperationSuccess,
}: ModalsProps) {
  return (
    <>
      {fulfillTarget && (
        <FulfillRequestModal
          target={fulfillTarget}
          availableStock={readyStock}
          onClose={onCloseFulfill}
          onSuccess={onOperationSuccess}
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
          errorMessage={rejectError}
        />
      )}
      {kitTarget && (
        <AssembleKitModal
          isOpen={true}
          onClose={onCloseKit}
          onSuccess={onOperationSuccess}
          readyStock={readyStock}
          inTransitStock={inTransitStock}
          integrators={integrators}
          kitTarget={kitTarget}
          canEscalate={Boolean(onOpenRequestSuporte)}
          initialIntegratorOrgId={kitTarget.requesterOrg?.id}
          initialRequestId={kitTarget.id}
          initialConsumerAccountId={kitTarget.consumerAccountId ?? undefined}
          initialConsumerName={kitTarget.consumerAccount?.name ?? undefined}
          requiredCamerasCount={kitTarget.kitCamerasCount ?? undefined}
        />
      )}
      {groupFulfillTarget && onCloseGroupFulfill && (
        <FulfillKitGroupModal
          group={groupFulfillTarget}
          availableStock={readyStock}
          onClose={onCloseGroupFulfill}
          onSuccess={onOperationSuccess}
        />
      )}
    </>
  );
}
