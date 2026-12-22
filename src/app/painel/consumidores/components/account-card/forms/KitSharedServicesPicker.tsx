'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import {
  canHardwareReceiveServices,
  isAppPersonalizationServiceCode,
} from '@/modules/contracts/domain/hardware-service-eligibility-rules';
import { CategorizedServicesSelector } from '../CategorizedServicesSelector';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { collectAllMemberServiceIds } from './kit-unit-services';

const MAX_SHARED_SERVICES = 12;

function resolveEligibleSharedServices(
  products: readonly ProductOptionDto[],
  members: readonly KitEquipmentDraft[],
  existingHardwareIds: readonly string[],
  existingServiceIds: readonly string[],
) {
  const existingSet = new Set(existingServiceIds);
  const memberServiceIds = new Set<string>();
  const catalogHwIds = new Set(existingHardwareIds);
  for (const member of members) {
    if (member.kind !== 'thirdParty' && member.productId) {
      catalogHwIds.add(member.productId);
      const hardware = products.find((product) => product.id === member.productId);
      for (const service of hardware?.baseServices ?? []) memberServiceIds.add(service.id);
    }
    for (const serviceId of collectAllMemberServiceIds(member)) memberServiceIds.add(serviceId);
  }

  const serviceOptions = products.filter(
    (prod) =>
      !prod.isHardware &&
      !isCrmManagedServiceCode(prod.code) &&
      !isAppPersonalizationServiceCode(prod.code) &&
      prod.currentPrice !== null &&
      !existingSet.has(prod.id) &&
      !memberServiceIds.has(prod.id),
  );

  const hasCameraInKit = members.some((member) => {
    if (member.kind === 'thirdParty') return true;
    const hw = products.find((product) => product.id === member.productId);
    return hw?.hardwareCategory ? canHardwareReceiveServices({ isHardware: true, hardwareCategory: hw.hardwareCategory }) : Boolean(hw?.associatedServices.length);
  }) || existingHardwareIds.some((hwId) => {
    const hw = products.find((product) => product.id === hwId);
    return hw?.hardwareCategory ? canHardwareReceiveServices({ isHardware: true, hardwareCategory: hw.hardwareCategory }) : Boolean(hw?.associatedServices.length);
  });
  if (!hasCameraInKit) return [];
  if (catalogHwIds.size === 0) return serviceOptions;

  const compatibleIds = new Set<string>();
  for (const prod of products) {
    if (!catalogHwIds.has(prod.id)) continue;
    for (const srv of prod.associatedServices) {
      compatibleIds.add(srv.id);
    }
  }
  return serviceOptions.filter((srv) => compatibleIds.has(srv.id));
}

/** Seletor de serviços compartilhados no nível do kit (não acoplados a um único hardware). */
export function KitSharedServicesPicker({
  products,
  members,
  existingHardwareIds,
  existingServiceIds,
  selectedIds,
  disabled,
  onChange,
}: {
  readonly products: readonly ProductOptionDto[];
  readonly members: readonly KitEquipmentDraft[];
  readonly existingHardwareIds: readonly string[];
  readonly existingServiceIds: readonly string[];
  readonly selectedIds: readonly string[];
  readonly disabled: boolean;
  readonly onChange: (serviceIds: string[]) => void;
}) {
  const eligible = resolveEligibleSharedServices(
    products,
    members,
    existingHardwareIds,
    existingServiceIds,
  );
  if (eligible.length === 0) return null;

  return (
    <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)]/60 p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[var(--text-primary)]">
          Serviços compartilhados do kit (opcional)
        </span>
        <span className="text-[10px] text-[var(--text-muted)]">
          Até {MAX_SHARED_SERVICES} serviço(s) no nível do kit
        </span>
      </div>
      <CategorizedServicesSelector
        services={eligible}
        selectedIds={selectedIds}
        disabled={disabled}
        layout="list"
        onChange={(next) => onChange(next.slice(0, MAX_SHARED_SERVICES))}
      />
    </div>
  );
}
