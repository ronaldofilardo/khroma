'use client';

import type { FC } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { ComboKindToggle } from './combo-kind-toggle';
import { CatalogEquipmentFields } from './catalog-equipment-fields';
import { ThirdPartyEquipmentFields } from './third-party-equipment-fields';
import { getAvailableCatalogOptionsForMember } from './combo-stock-availability';

interface ComboEquipmentEditorProps {
  readonly id: string;
  readonly value: ComboEquipmentDraft;
  readonly allMembers?: readonly ComboEquipmentDraft[];
  readonly memberIndex?: number;
  readonly allowOutOfStock?: boolean;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly removable: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
  readonly onRemove: () => void;
}

export const ComboEquipmentEditor: FC<ComboEquipmentEditorProps> = ({
  id,
  value,
  allMembers,
  memberIndex = 0,
  allowOutOfStock = true,
  products,
  disabled,
  removable,
  onChange,
  onRemove,
}) => {
  const { inStock, outOfStock } = getAvailableCatalogOptionsForMember(
    products,
    allMembers ?? [value],
    memberIndex,
  );

  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-2.5">
      <ComboKindToggle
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
        />
      ) : (
        <ThirdPartyEquipmentFields
          id={id}
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
      )}

    </fieldset>
  );
};
