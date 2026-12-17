'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ExistingKitSummary } from './kit-existing-summary';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { KitConfiguration } from './kit-configuration';
import { KitSharedServicesPicker } from './KitSharedServicesPicker';
import { KitTargetSelector } from './KitTargetSelector';

type Props = {
  readonly accountId: string;
  readonly name: string;
  readonly nameError?: string;
  readonly showName: boolean;
  readonly allowEmpty: boolean;
  readonly members: readonly KitEquipmentDraft[];
  readonly products: readonly ProductOptionDto[];
  readonly pending: boolean;
  readonly existingKits: readonly ExistingKitSummary[];
  readonly targetKitId: string;
  readonly existingHardwareIds: readonly string[];
  readonly existingServiceIds: readonly string[];
  readonly sharedServiceIds: readonly string[];
  readonly onNameChange: (name: string) => void;
  readonly onMemberChange: (index: number, value: KitEquipmentDraft) => void;
  readonly onMemberRemove: (index: number) => void;
  readonly onMemberAdd: () => void;
  readonly onMemberExpand: (index: number) => void;
  readonly onSharedServicesChange: (serviceIds: string[]) => void;
  readonly onTargetChange: (targetKitId: string) => void;
};

export function KitEditorSection({
  accountId, name, nameError, showName, allowEmpty, members, products, pending,
  existingKits, targetKitId, existingHardwareIds, existingServiceIds, sharedServiceIds,
  onNameChange, onMemberChange, onMemberRemove, onMemberAdd, onMemberExpand,
  onSharedServicesChange, onTargetChange,
}: Props) {
  return (
    <>
      <KitTargetSelector existingKits={existingKits} targetKitId={targetKitId} disabled={pending} onChange={onTargetChange} />
      <p className="text-[11px] text-[var(--text-secondary)]">
        Os serviços básicos homologados já são incluídos em cada equipamento; você pode adicionar serviços opcionais. A Licença CRM (KMC-0101) é compartilhada 1× por conta.
      </p>
      <KitConfiguration
        accountId={accountId} name={name} showName={showName} allowEmpty={allowEmpty}
        nameError={nameError} members={members} products={products} pending={pending}
        onNameChange={onNameChange} onMemberChange={onMemberChange} onMemberRemove={onMemberRemove}
        onMemberAdd={onMemberAdd} onMemberExpand={onMemberExpand}
      />
      <KitSharedServicesPicker
        products={products} members={members} existingHardwareIds={existingHardwareIds}
        existingServiceIds={existingServiceIds} selectedIds={sharedServiceIds} disabled={pending}
        onChange={onSharedServicesChange}
      />
    </>
  );
}
