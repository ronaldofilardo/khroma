'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { CategorizedServicesSelector } from '../CategorizedServicesSelector';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

function resolveMemberServiceGroups(
  member: KitEquipmentDraft,
  products: readonly ProductOptionDto[],
) {
  if (member.kind === 'thirdParty') {
    return {
      baseServices: [],
      eligible: products.filter((prod) => !prod.isHardware && !isCrmManagedServiceCode(prod.code)),
    };
  }
  const hardware = products.find((prod) => prod.id === member.productId);
  if (!hardware) return null;
  return {
    baseServices: (hardware.baseServices ?? []).filter((srv) => !isCrmManagedServiceCode(srv.code)),
    eligible: hardware.associatedServices.filter((srv) => !isCrmManagedServiceCode(srv.code)),
  };
}

/** Seletor de serviços vinculados exclusivamente a um equipamento do kit. */
export function KitMemberServicesPicker({
  member,
  products,
  disabled,
  onChange,
}: {
  readonly member: KitEquipmentDraft;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly onChange: (serviceIds: string[]) => void;
}) {
  const serviceGroups = resolveMemberServiceGroups(member, products);
  const selectedIds = member.serviceIds ?? [];

  if (serviceGroups === null) {
    return (
      <div className="rounded border border-dashed border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
        Selecione o modelo acima para vincular serviços a este equipamento.
      </div>
    );
  }

  const { baseServices, eligible } = serviceGroups;
  if (baseServices.length === 0 && eligible.length === 0) return null;

  return (
    <div className="mt-1 flex flex-col gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)]/60 p-2.5">
      {baseServices.length > 0 && (
        <div className="flex flex-col gap-1 rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[var(--status-active-text)]">
              Serviços obrigatórios deste equipamento
            </span>
            <span className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--status-active-text)]">
              BÁSICA · Obrigatório no kit
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {baseServices.map((srv) => (
              <span
                key={srv.id}
                className="rounded border border-[var(--status-active-border)] bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
              >
                {srv.code} — {srv.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {eligible.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">
              Serviços opcionais deste equipamento
            </span>
            {member.kind === 'catalogRequest' && member.quantity > 1 && (
              <span className="text-[10px] text-[var(--status-pending-text)]">
                Aplicado em cada uma das {member.quantity} unidades (ou expanda acima para diferenciar)
              </span>
            )}
          </div>
          <CategorizedServicesSelector
            services={eligible}
            selectedIds={selectedIds}
            disabled={disabled}
            layout="list"
            onChange={onChange}
          />
        </div>
      )}
    </div>
  );
}
