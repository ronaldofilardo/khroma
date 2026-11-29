'use client';

import { Label } from '@/design-system/typography/label';
import type { AssociatedServiceOptionDto } from '@/app/painel/consumidores/dto';
import { ServiceCheckboxList } from '../ServiceCheckboxList';
import { INPUT_CLASS } from '../constants';

type ParentEquipmentOption = {
  readonly id: string;
  readonly description: string;
  readonly productLabel: string;
  readonly serialNumber?: string | null;
};

/** Vinculação do serviço a um equipamento pai e cardápio de serviços opcionais. */
export function CatalogServiceFields({
  accountId,
  isHardware,
  hasSelectedProduct,
  parentEquipments,
  associatedServices,
  selectedServiceIds,
  onServiceIdsChange,
  disabled,
}: {
  readonly accountId: string;
  readonly isHardware: boolean;
  readonly hasSelectedProduct: boolean;
  readonly parentEquipments: readonly ParentEquipmentOption[];
  readonly associatedServices: readonly AssociatedServiceOptionDto[];
  readonly selectedServiceIds: string[];
  readonly onServiceIdsChange: (ids: string[]) => void;
  readonly disabled: boolean;
}) {
  return (
    <>
      {!isHardware && hasSelectedProduct && parentEquipments.length > 0 && (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
          <Label htmlFor={`modal-asset-parent-${accountId}`}>
            Vincular este Serviço a um Equipamento da Conta (Opcional)
          </Label>
          <select
            id={`modal-asset-parent-${accountId}`}
            name="parentItemId"
            disabled={disabled}
            className={`${INPUT_CLASS} mt-1`}
          >
            <option value="">Serviço Avulso (sem equipamento pai vinculado)</option>
            {parentEquipments.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.description} ({parent.productLabel}) {parent.serialNumber ? `— S/N: ${parent.serialNumber}` : ''}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Permite acoplar a licença deste serviço Khroma diretamente a um Totem Khroma ou Equipamento de Terceiros existente.
          </p>
        </div>
      )}

      {isHardware && hasSelectedProduct && (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs flex flex-col gap-2.5">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
            <span className="font-semibold text-[var(--text-primary)]">
              ⚡ Cardápio de Serviços Adicionais Homologados (Opcional):
            </span>
            <span className="text-[10px] text-[var(--text-muted)] font-medium">
              {selectedServiceIds.length} selecionado(s)
            </span>
          </div>

          {associatedServices.length === 0 ? (
            <p className="mt-2.5 text-[11px] text-[var(--text-muted)] italic">
              Este equipamento não possui serviços adicionais opcionais homologados no cardápio pelo Suporte.
            </p>
          ) : (
            <ServiceCheckboxList
              services={associatedServices}
              selectedIds={selectedServiceIds}
              onChange={onServiceIdsChange}
              label="Serviços Homologados"
            />
          )}

        </div>
      )}
    </>
  );
}
