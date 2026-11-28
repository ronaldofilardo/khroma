'use client';

import type { EquipmentItemDto } from '../types';

type ComponentListProps = {
  readonly availableComponents: readonly EquipmentItemDto[];
  readonly selectedComponents: readonly string[];
  readonly onToggle: (serial: string) => void;
};

export function AssembleComboComponentList({
  availableComponents,
  selectedComponents,
  onToggle,
}: ComponentListProps) {
  if (availableComponents.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--color-border-subtle)] p-3 text-center text-[11px] text-[var(--color-text-muted)]">
        Nenhuma câmera ou peça em estoque disponível para acoplamento.
      </div>
    );
  }

  return (
    <div className="max-h-36 overflow-y-auto border border-[var(--color-border-subtle)] rounded p-2 flex flex-col gap-1.5 bg-[var(--color-surface-subtle)]">
      {availableComponents.map((component) => {
        const isChecked = selectedComponents.includes(component.serialNumber);
        return (
          <label key={component.id} className="flex items-center gap-2 text-[11px] p-1 rounded hover:bg-[var(--color-surface)] cursor-pointer">
            <input type="checkbox" checked={isChecked} onChange={() => onToggle(component.serialNumber)} />
            <span className="font-mono font-medium">{component.serialNumber}</span>
            <span className="text-[var(--color-text-muted)]">({component.product.name})</span>
          </label>
        );
      })}
    </div>
  );
}
