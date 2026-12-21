'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { assembleKitAction } from '@/modules/equipment/server/kit-actions';
import { initialKitActionState } from '@/modules/equipment/domain/kit-types';
import { calculateKitStockBreakdown, type KitStockBreakdown } from '@/modules/equipment/domain/kit-stock-shortage-rules';
import { resolveKitSerialPrefill } from '@/modules/equipment/domain/kit-serial-prefill-rules';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';
import type { EquipmentItemDto } from '../types';

type Params = {
  readonly readyStock: readonly EquipmentItemDto[];
  readonly inTransitStock: readonly EquipmentItemDto[];
  readonly kitTarget?: EquipmentRequestDto;
  readonly initialSelectedSerials?: readonly string[];
  readonly initialIntegratorOrgId?: string;
  readonly requiredCamerasCount?: number;
  readonly onSuccess?: () => void;
  readonly onClose: () => void;
};

const matchesProduct = (eq: EquipmentItemDto, prod: { readonly id: string; readonly code: string }) =>
  eq.product.id === prod.id || eq.product.code === prod.code;

function getKitCandidates(readyStock: readonly EquipmentItemDto[], kitTarget: EquipmentRequestDto | undefined, selectedParent: string) {
  const parents = readyStock.filter((eq) => !eq.parentInventoryId && (!kitTarget || matchesProduct(eq, kitTarget.product)));
  const components = readyStock.filter((eq) =>
    eq.serialNumber !== selectedParent && !eq.parentInventoryId && (!kitTarget?.kitCameraProduct || matchesProduct(eq, kitTarget.kitCameraProduct)),
  );
  return { parents, components };
}

function resolveModalContentMode(isWaitingSync: boolean, breakdown: KitStockBreakdown | null, kitTarget?: EquipmentRequestDto): 'waiting' | 'blocked' | 'form' {
  if (isWaitingSync) return 'waiting';
  if (breakdown && kitTarget && !breakdown.canAssembleAtLeastOne) return 'blocked';
  return 'form';
}

function resolveCamCount(requiredCamerasCount?: number, kitTarget?: EquipmentRequestDto): number | undefined {
  if (requiredCamerasCount) return requiredCamerasCount;
  return kitTarget?.kitCamerasCount ?? undefined;
}

export function useAssembleKitModalState({
  readyStock, inTransitStock, kitTarget, initialSelectedSerials,
  initialIntegratorOrgId, requiredCamerasCount, onSuccess, onClose,
}: Params) {
  const [state, formAction, isPending] = useActionState(assembleKitAction, initialKitActionState);
  const [selectedParent, setSelectedParent] = useState('');
  const [selectedComponents, setSelectedComponents] = useState<readonly string[]>([]);
  const [selectedIntegrator, setSelectedIntegrator] = useState(initialIntegratorOrgId ?? '');
  const hasAppliedPrefillRef = useRef(false);

  const prefill = kitTarget ? resolveKitSerialPrefill(kitTarget, readyStock, initialSelectedSerials) : null;
  const breakdown = kitTarget ? calculateKitStockBreakdown(kitTarget, readyStock, inTransitStock) : null;
  const effectiveCamCount = resolveCamCount(requiredCamerasCount, kitTarget);
  const { parents, components } = getKitCandidates(readyStock, kitTarget, selectedParent);
  const mode = resolveModalContentMode(Boolean(prefill?.isWaitingSync), breakdown, kitTarget);

  useEffect(() => { if (initialIntegratorOrgId) setSelectedIntegrator(initialIntegratorOrgId); }, [initialIntegratorOrgId]);
  useEffect(() => { if (state.ok) { onSuccess?.(); onClose(); } }, [state, onSuccess, onClose]);
  useEffect(() => {
    if (hasAppliedPrefillRef.current || !prefill || prefill.isWaitingSync) return;
    if (!prefill.parentSerial && prefill.componentSerials.length === 0) return;
    hasAppliedPrefillRef.current = true;
    if (prefill.parentSerial) setSelectedParent(prefill.parentSerial);
    if (prefill.componentSerials.length > 0) setSelectedComponents(prefill.componentSerials);
  }, [prefill]);

  const toggleComponent = (serial: string) =>
    setSelectedComponents((prev) => prev.includes(serial) ? prev.filter((sn) => sn !== serial) : [...prev, serial]);

  return {
    state, formAction, isPending, selectedParent, setSelectedParent, selectedComponents,
    selectedIntegrator, setSelectedIntegrator, toggleComponent, breakdown, effectiveCamCount, parents, components, mode,
  };
}
