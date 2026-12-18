'use client';

import type { FC } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { KitKindToggle } from './kit-kind-toggle';
import { CatalogEquipmentFields } from './catalog-equipment-fields';
import { ThirdPartyEquipmentFields } from './third-party-equipment-fields';
import { KitMemberServicesPicker } from './KitMemberServicesPicker';
import { getAvailableCatalogOptionsForMember } from './kit-stock-availability';

interface KitEquipmentEditorProps {
  readonly id: string;
  readonly value: KitEquipmentDraft;
  readonly allMembers?: readonly KitEquipmentDraft[];
  readonly memberIndex?: number;
  readonly allowOutOfStock?: boolean;
  readonly showServicePicker?: boolean;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly removable: boolean;
  readonly onChange: (value: KitEquipmentDraft) => void;
  readonly onRemove: () => void;
  readonly onExpandUnits?: () => void;
}

export const KitEquipmentEditor: FC<KitEquipmentEditorProps> = ({
  id,
  value,
  allMembers,
  memberIndex = 0,
  allowOutOfStock = true,
  showServicePicker = true,
  products,
  disabled,
  removable,
  onChange,
  onRemove,
  onExpandUnits,
}) => {
  const { inStock, outOfStock } = getAvailableCatalogOptionsForMember(
    products,
    allMembers ?? [value],
    memberIndex,
  );

  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-2.5">
      <KitKindToggle
        id={id}
        kind={value.kind}
        removable={removable}
        disabled={disabled}
        onChange={onChange}
        onRemove={onRemove}
      />

      {value.kind === 'catalog' || value.kind === 'catalogRequest' ? (
        <CatalogEquipmentFields
          id={id}
          value={value}
          inStockOptions={inStock}
          outOfStockProducts={allowOutOfStock ? outOfStock : []}
          allProducts={products}
          disabled={disabled}
          onChange={onChange}
          onExpandUnits={onExpandUnits}
        />
      ) : (
        <ThirdPartyEquipmentFields
          id={id}
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
      )}

      {showServicePicker && (
        <KitMemberServicesPicker
          member={value}
          products={products}
          disabled={disabled}
          onChange={(serviceIds) => onChange({ ...value, serviceIds })}
          onUnitServicesChange={(unitServiceIds) => {
            if (value.kind === 'catalogRequest') onChange({ ...value, unitServiceIds });
          }}
        />
      )}
    </fieldset>
  );
};
