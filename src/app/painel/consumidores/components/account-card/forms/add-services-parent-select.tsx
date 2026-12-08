'use client';

import { Label } from '@/design-system/typography/label';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import { INPUT_CLASS } from '../constants';

/** Seletor de equipamento pai (Khroma, Não Khroma ou avulso) para adicionar serviços. */
export function AddServicesParentSelect({
  accountId,
  parentEquipments,
  selectedParentId,
  selectedParent,
  hasActiveEquipment,
  disabled,
  onChange,
}: {
  readonly accountId: string;
  readonly parentEquipments: readonly AssetDto[];
  readonly selectedParentId: string;
  readonly selectedParent: AssetDto | undefined;
  readonly hasActiveEquipment: boolean;
  readonly disabled: boolean;
  readonly onChange: (parentId: string) => void;
}) {
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
      <Label htmlFor={`add-services-parent-${accountId}`}>Equipamento de Destino</Label>
      <select
        id={`add-services-parent-${accountId}`}
        value={selectedParentId}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={`${INPUT_CLASS} mt-1`}
      >
        {parentEquipments.map((parent) => (
          <option key={parent.id} value={parent.id}>
            {`${parent.description} (${parent.productLabel})${parent.serialNumber ? ` — S/N: ${parent.serialNumber}` : ''}${!parent.hasComodato ? ' [Não Khroma]' : ''}`}
          </option>
        ))}
        {hasActiveEquipment && <option value="">Serviço Avulso (sem equipamento pai)</option>}
      </select>
      {selectedParent && !selectedParent.hasComodato && (
        <p className="mt-1.5 text-[11px] text-amber-200">
          Equipamento próprio (Não Khroma): qualquer serviço ativo do catálogo pode ser acoplado sem aprovação prévia.
        </p>
      )}
    </div>
  );
}
