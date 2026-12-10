'use client';

import type { FC } from 'react';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CategorizedServicesSelector } from '../CategorizedServicesSelector';
import { filterKitCompatibleServices } from './kit-compatible-services';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

interface KitServicesSelectorProps {
  readonly products: readonly ProductOptionDto[];
  readonly members?: readonly KitEquipmentDraft[];
  readonly selectedIds: readonly string[];
  readonly disabled: boolean;
  readonly onChange: (selectedIds: string[]) => void;
}

export const KitServicesSelector: FC<KitServicesSelectorProps> = ({
  products,
  members = [],
  selectedIds,
  disabled,
  onChange,
}) => {
  const services = filterKitCompatibleServices(products, members);

  if (services.length === 0) {
    return <p className="text-xs text-[var(--text-secondary)]">Nenhum serviço compatível disponível.</p>;
  }

  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-2.5">
      <legend className="px-1 text-sm font-semibold text-[var(--text-primary)]">
        Serviços compartilhados pelo kit
      </legend>
      <p className="text-xs text-[var(--text-secondary)]">
        Selecione cada serviço compatível uma vez. Ele será cobrado uma vez por kit.
      </p>
      <CategorizedServicesSelector
        services={services}
        selectedIds={selectedIds}
        disabled={disabled}
        layout="grid"
        showPrice={true}
        onChange={onChange}
      />
    </fieldset>
  );
};
