'use client';

import { useState } from 'react';
import type { AssociatedServiceOptionDto } from '@/app/painel/consumidores/dto';
import { CategorizedServicesSelector } from '../CategorizedServicesSelector';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { resolveUnitServiceLists } from './kit-unit-services';

type RowProps = {
  readonly unitIndex: number; readonly unitLabel: string; readonly selectedIds: readonly string[];
  readonly eligible: readonly AssociatedServiceOptionDto[]; readonly expanded: boolean; readonly disabled: boolean;
  readonly onToggleExpand: () => void; readonly onApplyToAll: () => void; readonly onChange: (nextIds: string[]) => void;
};

function UnitServiceRow({
  unitIndex, unitLabel, selectedIds, eligible, expanded, disabled, onToggleExpand, onApplyToAll, onChange,
}: RowProps) {
  const hasOptional = selectedIds.length > 0;
  const badgeClass = hasOptional
    ? 'rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]'
    : 'rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]';

  return (
    <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)]/60 p-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[var(--text-primary)]">Unidade {unitIndex + 1} ({unitLabel})</span>
          <span className={badgeClass}>{hasOptional ? `+ ${selectedIds.length} opcional(is)` : 'Somente obrigatórios'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {hasOptional && (
            <button type="button" disabled={disabled} onClick={onApplyToAll} className="rounded border border-[var(--border-default)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50">
              Aplicar a todas
            </button>
          )}
          <button type="button" disabled={disabled} aria-expanded={expanded} onClick={onToggleExpand} className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)] disabled:opacity-50">
            {expanded ? 'Ocultar' : hasOptional ? 'Editar' : 'Adicionar opcionais'}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
          <CategorizedServicesSelector services={eligible} selectedIds={selectedIds} disabled={disabled} layout="list" onChange={onChange} />
        </div>
      )}
    </div>
  );
}

type SublistProps = {
  readonly member: Extract<KitEquipmentDraft, { kind: 'catalogRequest' }>;
  readonly productName: string;
  readonly eligible: readonly AssociatedServiceOptionDto[];
  readonly disabled: boolean;
  readonly onChangeUnitServices: (unitServiceIds: readonly (readonly string[])[]) => void;
};

/** Subdivide os serviços opcionais em seletores independentes para cada unidade do equipamento. */
export function KitUnitServicesSublist({ member, productName, eligible, disabled, onChangeUnitServices }: SublistProps) {
  const [expandedUnits, setExpandedUnits] = useState<Record<number, boolean>>({});
  const unitLists = resolveUnitServiceLists(member);
  const baseLabel = member.description.trim() || productName || 'Equipamento';

  return (
    <div className="max-h-72 overflow-y-auto flex flex-col gap-1.5 pr-0.5">
      {unitLists.map((unitIds, idx) => (
        <UnitServiceRow
          key={idx} unitIndex={idx} unitLabel={`${baseLabel} #${idx + 1}`} selectedIds={unitIds} eligible={eligible}
          expanded={Boolean(expandedUnits[idx])} disabled={disabled}
          onToggleExpand={() => setExpandedUnits((prev) => ({ ...prev, [idx]: !prev[idx] }))}
          onApplyToAll={() => onChangeUnitServices(unitLists.map(() => [...unitIds]))}
          onChange={(nextIds) => onChangeUnitServices(unitLists.map((list, pos) => (pos === idx ? nextIds : [...list])))}
        />
      ))}
    </div>
  );
}
