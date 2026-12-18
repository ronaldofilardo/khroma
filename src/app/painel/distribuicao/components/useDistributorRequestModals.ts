'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { resolveEquipmentRequestAction } from '@/modules/equipment/server/equipment-request-actions';
import type { EquipmentRequestGroup } from '@/modules/equipment/domain/request-grouping-rules';
import { initialRequestActionState, type EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { ResolveModalTarget } from './ResolveRequestModal';

export function useDistributorRequestModals(onOperationSuccess?: () => void) {
  const [rejectState, rejectFormAction, isRejectPending] = useActionState(
    resolveEquipmentRequestAction,
    initialRequestActionState,
  );
  const [fulfillTarget, setFulfillTarget] = useState<EquipmentRequestDto | null>(null);
  const [kitTarget, setKitTarget] = useState<EquipmentRequestDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ResolveModalTarget | null>(null);
  const [groupFulfillTarget, setGroupFulfillTarget] =
    useState<EquipmentRequestGroup<EquipmentRequestDto> | null>(null);
  const lastHandledRejectRef = useRef(rejectState);

  useEffect(() => {
    if (!rejectState.ok || lastHandledRejectRef.current === rejectState) return;
    lastHandledRejectRef.current = rejectState;
    setRejectTarget(null);
    onOperationSuccess?.();
  }, [rejectState, onOperationSuccess]);

  const openReject = (req: EquipmentRequestDto) =>
    setRejectTarget({
      id: req.id,
      status: 'RECUSADO',
      requesterName: req.requesterOrg?.name ?? 'Integrador',
      productName: req.product.name,
      quantity: req.quantity,
    });

  return {
    rejectState,
    rejectFormAction,
    isRejectPending,
    fulfillTarget,
    setFulfillTarget,
    kitTarget,
    setKitTarget,
    rejectTarget,
    setRejectTarget,
    groupFulfillTarget,
    setGroupFulfillTarget,
    openReject,
  };
}
