'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import {
  canHardwareReceiveServices,
  isAppPersonalizationServiceCode,
} from '@/modules/contracts/domain/hardware-service-eligibility-rules';
import { CategorizedServicesSelector } from '../CategorizedServicesSelector';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { KitUnitServicesSublist } from './KitUnitServicesSublist';

const isEquipmentServiceEligibleCode = (code: string) =>
  !isCrmManagedServiceCode(code) && !isAppPersonalizationServiceCode(code);

function resolveMemberServiceGroups(member: KitEquipmentDraft, products: readonly ProductOptionDto[]) {
  if (member.kind === 'thirdParty') {
    return { productName: member.name, baseServices: [], eligible: products.filter((prod) => !prod.isHardware && isEquipmentServiceEligibleCode(prod.code)) };
  }
  const hardware = products.find((prod) => prod.id === member.productId);
  if (!hardware) return null;
  if (hardware.hardwareCategory && !canHardwareReceiveServices({ isHardware: true, hardwareCategory: hardware.hardwareCategory })) {
    return { productName: hardware.name, baseServices: [], eligible: [] };
  }
  return {
    productName: hardware.name,
    baseServices: (hardware.baseServices ?? []).filter((srv) => isEquipmentServiceEligibleCode(srv.code)),
    eligible: hardware.associatedServices.filter((srv) => isEquipmentServiceEligibleCode(srv.code)),
  };
}

type PickerProps = {
  readonly member: KitEquipmentDraft;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly onChange: (serviceIds: string[]) => void;
  readonly onUnitServicesChange?: (unitServiceIds: readonly (readonly string[])[]) => void;
};

/** Seletor de serviços vinculados exclusivamente a um equipamento do kit. */
export function KitMemberServicesPicker({ member, products, disabled, onChange, onUnitServicesChange }: PickerProps) {
  const serviceGroups = resolveMemberServiceGroups(member, products);
  const selectedIds = member.serviceIds ?? [];

  if (serviceGroups === null) {
    return (
      <div className="rounded border border-dashed border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
        Selecione o modelo acima para vincular serviços a este equipamento.
      </div>
    );
  }
  const { productName, baseServices, eligible } = serviceGroups;
  if (baseServices.length === 0 && eligible.length === 0) return null;
  const isMultiUnit = member.kind === 'catalogRequest' && member.quantity > 1;

  return (
    <div className="mt-1 flex flex-col gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)]/60 p-2.5">
      {baseServices.length > 0 && (
        <div className="flex flex-col gap-1 rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[var(--status-active-text)]">Serviços obrigatórios deste equipamento</span>
            <span className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--status-active-text)]">
              {isMultiUnit ? `BÁSICA · Aplicado em todas as ${member.quantity} unidades` : 'BÁSICA · Obrigatório no kit'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {baseServices.map((srv) => (
              <span key={srv.id} className="rounded border border-[var(--status-active-border)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
                {srv.code} — {srv.name}
              </span>
            ))}
          </div>
        </div>
      )}
      {eligible.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">Serviços opcionais deste equipamento</span>
            {isMultiUnit && <span className="text-[10px] text-[var(--text-muted)]">Configuração independente por unidade</span>}
          </div>
          {isMultiUnit && onUnitServicesChange ? (
            <KitUnitServicesSublist member={member} productName={productName} eligible={eligible} disabled={disabled} onChangeUnitServices={onUnitServicesChange} />
          ) : (
            <CategorizedServicesSelector services={eligible} selectedIds={selectedIds} disabled={disabled} layout="list" onChange={onChange} />
          )}
        </div>
      )}
    </div>
  );
}
