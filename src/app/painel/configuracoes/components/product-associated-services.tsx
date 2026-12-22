'use client';

import { useState } from 'react';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import {
  canHardwareReceiveServices,
  isAppPersonalizationServiceCode,
} from '@/modules/contracts/domain/hardware-service-eligibility-rules';
import { ProductServiceCheckboxGrid } from './product-service-checkbox-grid';

function toggleServiceSelection(selected: readonly string[], serviceId: string, checked: boolean): string[] {
  return checked ? [...selected, serviceId] : selected.filter((id) => id !== serviceId);
}

export function ProductAssociatedServices({
  product,
  isHardware,
  hardwareCategory,
  availableServices = [],
}: {
  readonly product?: ProductDto;
  readonly isHardware?: boolean;
  readonly hardwareCategory?: ProductDto['hardwareCategory'];
  readonly availableServices?: readonly ProductDto[];
}) {
  const hardware = isHardware ?? product?.isHardware ?? false;
  const category = hardwareCategory !== undefined ? hardwareCategory : product?.hardwareCategory;
  const [baseServiceIds, setBaseServiceIds] = useState<string[]>([...(product?.baseServiceIds ?? [])]);
  const [associatedServiceIds, setAssociatedServiceIds] = useState<string[]>([...(product?.associatedServiceIds ?? [])]);
  const selectableServices = availableServices.filter(
    (service) => service.code !== CRM_APP_SERVICE_CODE && !isAppPersonalizationServiceCode(service.code),
  );
  const eligible = category === undefined
    ? hardware
    : canHardwareReceiveServices({ isHardware: hardware, hardwareCategory: category });

  if (!eligible || selectableServices.length === 0) return null;

  const handleToggleBase = (serviceId: string, checked: boolean) => {
    setBaseServiceIds((current) => toggleServiceSelection(current, serviceId, checked));
    if (checked) setAssociatedServiceIds((current) => current.filter((id) => id !== serviceId));
  };

  const handleToggleOptional = (serviceId: string, checked: boolean) => {
    setAssociatedServiceIds((current) => toggleServiceSelection(current, serviceId, checked));
  };

  return (
    <div className="flex flex-col gap-3 rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5">
      <div className="flex flex-col gap-0.5 border-b border-[var(--status-info-border)] pb-2">
        <span className="text-xs font-semibold text-[var(--status-info-text)]">
          3. Serviços Obrigatórios (BÁSICA) e Opcionais (PLUS) para Kits
        </span>
        <span className="text-[11px] text-[var(--color-text-secondary)]">
          Serviços obrigatórios são incluídos automaticamente quando o integrador/instalador inserir este equipamento em um kit.
        </span>
      </div>

      <div className="flex flex-col gap-1 border-b border-[var(--status-info-border)] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--status-info-text)]">
            BÁSICA — Serviços obrigatórios no kit
          </span>
          <span className="rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--status-active-text)]">
            Incluídos automaticamente
          </span>
        </div>
        <ProductServiceCheckboxGrid
          name="baseServiceIds"
          services={selectableServices}
          selectedIds={baseServiceIds}
          onToggle={handleToggleBase}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--status-info-text)]">
            PLUS — Add-ons homologados (Opcionais)
          </span>
          <span className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--status-info-text)]">
            Personalizável pelo Integrador
          </span>
        </div>
        <ProductServiceCheckboxGrid
          name="associatedServiceIds"
          services={selectableServices}
          selectedIds={associatedServiceIds}
          disabledIds={baseServiceIds}
          onToggle={handleToggleOptional}
        />
      </div>
    </div>
  );
}
