'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { CategorizedServicesSelector } from '../CategorizedServicesSelector';
import type { KitEquipmentDraft } from './KitEquipmentDraft';

function resolveMemberEligibleServices(
  member: KitEquipmentDraft,
  products: readonly ProductOptionDto[],
) {
  if (member.kind === 'thirdParty') {
    return products.filter((prod) => !prod.isHardware && !isCrmManagedServiceCode(prod.code));
  }
  const hardware = products.find((prod) => prod.id === member.productId);
  if (!hardware) return null;
  return hardware.associatedServices.filter((srv) => !isCrmManagedServiceCode(srv.code));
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
  const eligible = resolveMemberEligibleServices(member, products);
  const selectedIds = member.serviceIds ?? [];

  if (eligible === null) {
    return (
      <div className="rounded border border-dashed border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
        Selecione o modelo acima para vincular serviços a este equipamento.
      </div>
    );
  }

  return (
    <div className="mt-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)]/60 p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[var(--text-primary)]">
          Serviços deste equipamento
        </span>
        {member.kind === 'catalogRequest' && member.quantity > 1 && (
          <span className="text-[10px] text-[var(--status-pending-text)]">
            Aplicado em cada uma das {member.quantity} unidades (ou expanda acima para diferenciar)
          </span>
        )}
      </div>
      {eligible.length === 0 ? (
        <span className="text-[11px] text-[var(--text-muted)]">
          Nenhum serviço homologado compatível com este modelo.
        </span>
      ) : (
        <CategorizedServicesSelector
          services={eligible}
          selectedIds={selectedIds}
          disabled={disabled}
          layout="list"
          onChange={onChange}
        />
      )}
    </div>
  );
}
