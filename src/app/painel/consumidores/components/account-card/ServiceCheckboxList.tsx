'use client';

import type { FC } from 'react';
import type { ServiceCheckboxListProps } from '@/app/painel/consumidores/types/account-card-props';
import { CategorizedServicesSelector } from './CategorizedServicesSelector';

export const ServiceCheckboxList: FC<ServiceCheckboxListProps> = ({
  services,
  selectedIds,
  onChange,
  showPrice = true,
  disabled = false,
}) => {
  if (services.length === 0) {
    return (
      <span className="text-[11px] text-[var(--text-muted)] italic">
        Nenhum serviço avulso ativo no catálogo no momento.
      </span>
    );
  }

  return (
    <div className="mt-2.5">
      <CategorizedServicesSelector
        services={services}
        selectedIds={selectedIds}
        onChange={onChange}
        showPrice={showPrice}
        disabled={disabled}
        layout="list"
        inputName="serviceIds"
      />
    </div>
  );
};
