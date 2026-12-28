'use client';

import type { ExistingKitSummary } from './kit-existing-summary';
import { Label } from '@/design-system/typography/label';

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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2.5 text-xs">
      <Label htmlFor="kit-target-select" weight="semibold" className="text-[var(--status-info-text)]">
        Destino na aba Kit
      </Label>
      <select
        id="kit-target-select"
        disabled={disabled}
        value={targetKitId}
        onChange={(event) => onChange(event.target.value)}
        className="rounded border border-[var(--status-info-border)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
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
