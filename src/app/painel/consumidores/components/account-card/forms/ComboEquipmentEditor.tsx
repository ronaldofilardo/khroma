'use client';

import type { FC } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { ComboKindToggle } from './combo-kind-toggle';
import { CatalogEquipmentFields } from './catalog-equipment-fields';
import { ThirdPartyEquipmentFields } from './third-party-equipment-fields';

interface ComboEquipmentEditorProps {
  readonly id: string;
  readonly value: ComboEquipmentDraft;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly removable: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
  readonly onRemove: () => void;
}

export const ComboEquipmentEditor: FC<ComboEquipmentEditorProps> = ({
  id,
  value,
  products,
  disabled,
  removable,
  onChange,
  onRemove,
}) => {
  const catalogEquipment = products.filter(
    (product) => product.isHardware && (product.availableSerials?.length ?? 0) > 0,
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

      {value.kind === 'catalog' ? (
        <CatalogEquipmentFields
          id={id}
          value={value}
          products={catalogEquipment}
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
