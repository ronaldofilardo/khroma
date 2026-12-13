'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';

/** Seletor múltiplo de equipamentos (mostrando serviços já vinculados) ou serviço avulso. */
export function AddServicesParentSelect({
  accountItems, parentEquipments, selectedParentIds, hasActiveEquipment, disabled, onChange,
}: {
  readonly accountItems: readonly AssetDto[];
  readonly parentEquipments: readonly AssetDto[];
  readonly selectedParentIds: readonly string[];
  readonly hasActiveEquipment: boolean;
  readonly disabled: boolean;
  readonly onChange: (parentIds: string[]) => void;
}) {
  const isStandalone = selectedParentIds.length === 0;
  const allSelected = parentEquipments.length > 0 && parentEquipments.every((eq) => selectedParentIds.includes(eq.id));
  const toggleEquipment = (id: string) =>
    onChange(selectedParentIds.includes(id) ? selectedParentIds.filter((entry) => entry !== id) : [...selectedParentIds, id]);

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[var(--text-primary)]">Equipamento(s) de Destino</span>
        {parentEquipments.length > 1 && (
          <button
            type="button" disabled={disabled}
            onClick={() => onChange(allSelected ? [] : parentEquipments.map((eq) => eq.id))}
            className="text-[11px] font-medium text-[var(--status-info-text)] hover:text-[var(--status-info-text)] disabled:opacity-50"
          >
            {allSelected ? 'Desmarcar todos' : `Selecionar todos (${parentEquipments.length})`}
          </button>
        )}
      </div>

      <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
        {parentEquipments.map((parent) => {
          const checked = selectedParentIds.includes(parent.id);
          const linked = accountItems.filter((asset) => asset.parentItemId === parent.id && asset.replacedByItemId === null);
          const linkedSummary = linked.length > 0 ? linked.map((srv) => srv.description).join(', ') : 'sem serviços vinculados';

          return (
            <label
              key={parent.id}
              className={`flex cursor-pointer flex-col gap-0.5 rounded border px-2.5 py-2 transition ${
                checked ? 'border-[var(--status-info-border)] bg-[var(--status-info-surface)]' : 'border-[var(--border-subtle)] bg-[var(--surface-card)]/60'
              }`}
            >
              <span className="flex flex-wrap items-center gap-2 font-medium text-[var(--text-primary)]">
                <input type="checkbox" disabled={disabled} checked={checked} onChange={() => toggleEquipment(parent.id)} className="h-3.5 w-3.5 accent-[var(--status-info-text)]" />
                <span>{parent.description} ({parent.productLabel}){parent.serialNumber ? ` — S/N: ${parent.serialNumber}` : ''}</span>
                {parent.equipmentKitName && <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] text-[var(--status-info-text)]">Kit: {parent.equipmentKitName}</span>}
                {!parent.hasComodato && <span className="rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] text-[var(--status-pending-text)]">Não Khroma</span>}
              </span>
              <span className="pl-5 text-[11px] text-[var(--text-muted)]">Vinculados: {linkedSummary}</span>
            </label>
          );
        })}
        {hasActiveEquipment && (
          <label className="flex cursor-pointer items-center gap-2 rounded border border-[var(--border-subtle)] px-2.5 py-1.5 text-[var(--text-secondary)]">
            <input type="checkbox" disabled={disabled} checked={isStandalone} onChange={() => onChange([])} className="h-3.5 w-3.5 accent-[var(--status-active-text)]" />
            <span>Serviço Avulso (sem equipamento pai)</span>
          </label>
        )}
      </div>
    </div>
  );
}
