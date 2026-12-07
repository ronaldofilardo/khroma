'use client';

import type { EquipmentItemDto } from '../types';

type RowProps = {
  readonly equipment: EquipmentItemDto;
  readonly onOpenComboModal: (eq: EquipmentItemDto) => void;
  readonly formAction: (payload: FormData) => void;
  readonly isPending: boolean;
};

export function InTransitEquipmentRow({ equipment, onOpenComboModal, formAction, isPending }: RowProps) {
  const isCombo = Boolean(equipment.bundleComponents && equipment.bundleComponents.length > 0);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 gap-2">
      <div className="flex items-center gap-3">
        <span className="font-mono font-bold text-xs text-[var(--text-primary)]">{equipment.serialNumber}</span>
        <span className="text-xs text-[var(--text-secondary)]">— {equipment.product.name}</span>
        {isCombo && (
          <span className="rounded bg-indigo-500/20 text-indigo-400 text-[10px] font-bold px-1.5 py-0.5">
            📦 Personalização ({equipment.bundleComponents?.length} câmeras)
          </span>
        )}
      </div>

      {isCombo ? (
        <button
          type="button"
          onClick={() => onOpenComboModal(equipment)}
          className="rounded bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          🔍 Conferir Personalização
        </button>
      ) : (
        <form action={formAction}>
          <input type="hidden" name="serialNumbers" value={equipment.serialNumber} />
          <input type="hidden" name="stage" value="INTEGRADOR" />
          <button
            type="submit"
            disabled={isPending}
            className="rounded border border-emerald-500/50 px-2.5 py-1 text-xs font-semibold text-emerald-500 hover:bg-emerald-500/10 transition-colors"
          >
            Aceitar Unidade
          </button>
        </form>
      )}
    </div>
  );
}
