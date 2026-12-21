'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

type Props = {
  readonly kitTarget?: EquipmentRequestDto;
  readonly consumerName?: string;
  readonly requiredCamerasCount?: number;
};

function resolveConsumerName(consumerName?: string, kitTarget?: EquipmentRequestDto): string | null {
  if (consumerName) return consumerName;
  if (kitTarget?.consumerAccount) return kitTarget.consumerAccount.name;
  return null;
}

function formatEquipmentSummary(kitTarget?: EquipmentRequestDto): string | null {
  if (!kitTarget) return null;
  const fulfilled = kitTarget._count ? kitTarget._count.fulfillments : 0;
  const remaining = Math.max(0, kitTarget.quantity - fulfilled);
  const label = `${kitTarget.product.code} — ${kitTarget.product.name}`;
  if (kitTarget.quantity > 1) {
    const currentIndex = Math.min(kitTarget.quantity, fulfilled + 1);
    return `Kit ${currentIndex} de ${kitTarget.quantity} • Restam ${remaining} kit(s) — ${label}`;
  }
  return `1 kit — ${label}`;
}

function formatCameraSummary(camCount: number | null, camProduct?: { readonly code: string; readonly name: string } | null): string | null {
  if (!camCount) return null;
  if (!camProduct) return `${camCount}× câmera(s)`;
  return `${camCount}× ${camProduct.code} — ${camProduct.name}`;
}

export function AssembleKitContextCard({ kitTarget, consumerName, requiredCamerasCount }: Props) {
  const displayConsumer = resolveConsumerName(consumerName, kitTarget);
  const equipmentSummary = formatEquipmentSummary(kitTarget);
  const cameraSummary = formatCameraSummary(requiredCamerasCount ?? kitTarget?.kitCamerasCount ?? null, kitTarget?.kitCameraProduct);

  if (!displayConsumer && !equipmentSummary) return null;

  return (
    <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3 text-[var(--status-info-text)] flex flex-col gap-1">
      {displayConsumer && (
        <div>
          <span className="font-bold">Atendimento ao Cliente: </span>
          <span className="text-sm font-semibold text-[var(--text-primary)]">{displayConsumer}</span>
        </div>
      )}
      {equipmentSummary && (
        <div className="text-[11px] text-[var(--text-primary)]">
          <span className="font-semibold text-[var(--status-info-text)]">Equipamento Principal: </span>
          {equipmentSummary}
        </div>
      )}
      {cameraSummary && (
        <div className="text-[11px] text-[var(--text-primary)]">
          <span className="font-semibold text-[var(--status-info-text)]">Câmeras do Kit: </span>
          {cameraSummary}
        </div>
      )}
    </div>
  );
}
