'use client';

import type { ExistingKitSummary } from './kit-existing-summary';

type KitTargetSelectorProps = {
  readonly existingKits: readonly ExistingKitSummary[];
  readonly targetKitId: string;
  readonly disabled: boolean;
  readonly onChange: (targetId: string) => void;
};

/** Seletor de destino na aba Kit: evoluir um kit existente ou criar um novo. */
export function KitTargetSelector({
  existingKits,
  targetKitId,
  disabled,
  onChange,
}: KitTargetSelectorProps) {
  if (existingKits.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-xs">
      <label htmlFor="kit-target-select" className="font-semibold text-indigo-200">
        Destino na aba Kit
      </label>
      <select
        id="kit-target-select"
        disabled={disabled}
        value={targetKitId}
        onChange={(event) => onChange(event.target.value)}
        className="rounded border border-indigo-400/40 bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
      >
        {existingKits.map((kit) => (
          <option key={kit.id} value={kit.id}>
            Adicionar ao kit: {kit.name} ({kit.hardwareCount} equip., {kit.serviceCount} serv.)
          </option>
        ))}
        <option value="NEW">+ Criar novo kit separado</option>
      </select>
    </div>
  );
}
