'use client';

import type { FC } from 'react';
import { useMemo, useState } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { PendingReceivedEquipmentDto } from '@/app/painel/consumidores/received-equipment-dto';
import { AccountCardHeader } from './AccountCardHeader';
import { AccountAssetsList } from './AccountAssetsList';
import { AccountAssetComposer } from './AccountAssetComposer';
import { AccountCardModals } from './AccountCardModals';
import { PendingReceivedEquipmentBanner } from './PendingReceivedEquipmentBanner';
import type { LinkAssetPreset } from './hooks/useLinkAssetModal';
import { useEditAssetModal } from './hooks/useEditAssetModal';
import { useDeleteAssetModal } from './hooks/useDeleteAssetModal';
import { useModalMarginControl } from './hooks/useModalMarginControl';

export interface AccountCardProps {
  readonly account: AccountDto; readonly products: readonly ProductOptionDto[];
  readonly canManage: boolean; readonly showAccountName?: boolean;
  readonly requestRouting?: { readonly destination: string; readonly targetName: string } | null;
  readonly initialComposerPreset?: LinkAssetPreset;
  readonly pendingReceivedEquipments?: readonly PendingReceivedEquipmentDto[];
}

export const AccountCard: FC<AccountCardProps> = ({
  account, products, canManage, showAccountName = true, requestRouting = null,
  initialComposerPreset, pendingReceivedEquipments = [],
}) => {
  const [replacementAsset, setReplacementAsset] = useState<AccountDto['items'][number] | null>(null);
  const [assignAsset, setAssignAsset] = useState<AccountDto['items'][number] | null>(null);
  const [requestAsset, setRequestAsset] = useState<AccountDto['items'][number] | null>(null);
  const [kitShipmentTarget, setKitShipmentTarget] = useState<{ readonly kitName: string; readonly assets: readonly AccountDto['items'][number][] } | null>(null);
  const [renameKitTarget, setRenameKitTarget] = useState<{ readonly id: string; readonly name: string } | null>(null);
  const [preferredKitId, setPreferredKitId] = useState<string | null>(null);
  const [preferredParentId, setPreferredParentId] = useState<string | null>(null);
  const [focusTab, setFocusTab] = useState<'kit' | 'services' | 'catalog'>('kit');
  const [focusNonce, setFocusNonce] = useState(0);
  const [externalPreset, setExternalPreset] = useState<LinkAssetPreset | null>(null);
  const [externalPresetNonce, setExternalPresetNonce] = useState(0);
  const editModal = useEditAssetModal();
  const deleteModal = useDeleteAssetModal();
  const marginControl = useModalMarginControl(account.dueDay, account.commercialTerms);
  const serviceEligibleProductIds = useMemo(
    () => new Set(products.filter((prod) => prod.associatedServices.length > 0).map((prod) => prod.id)),
    [products],
  );

  const handleSelectReceived = (record: PendingReceivedEquipmentDto) => {
    const existing = record.targetContractItemId
      ? account.items.find((entry) => entry.id === record.targetContractItemId)
      : undefined;
    if (existing) { setAssignAsset(existing); return; }
    setExternalPreset({
      activeTab: 'catalog', selectedProductId: record.productId,
      serialNumberInput: record.serialNumber, descriptionInput: `${record.productName} — ${record.serialNumber}`,
    });
    setExternalPresetNonce((cur) => cur + 1);
  };

  const assetsSection = (
    <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border-default)] pt-4">
      <PendingReceivedEquipmentBanner equipments={pendingReceivedEquipments} canManage={canManage} onSelectEquipment={handleSelectReceived} />
      <AccountAssetsList
        items={account.items} canManage={canManage} serviceEligibleProductIds={serviceEligibleProductIds}
        onEdit={editModal.open} onDelete={deleteModal.open} onReplace={setReplacementAsset}
        onAssignSerial={setAssignAsset} onRequestShipment={setRequestAsset} onRenameKit={setRenameKitTarget}
        onRequestKitShipment={(kitName, assets) => setKitShipmentTarget({ kitName, assets })}
        onAddToKit={(kitId) => { setPreferredKitId(kitId); setFocusTab('kit'); setFocusNonce((cur) => cur + 1); }}
        onAddServiceForHardware={(hardwareId) => { setPreferredParentId(hardwareId); setFocusTab('services'); setFocusNonce((cur) => cur + 1); }}
      />
    </div>
  );

  const containerClass = showAccountName ? 'rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4' : 'flex flex-col gap-2';

  return (
    <div className={containerClass}>
      <AccountCardHeader account={account} canManage={canManage} showAccountName={showAccountName} />
      {canManage ? (
        <AccountAssetComposer
          account={account} products={products} preferredKitId={preferredKitId} preferredParentId={preferredParentId}
          focusTab={focusTab} focusNonce={focusNonce} initialPreset={initialComposerPreset}
          externalPreset={externalPreset} externalPresetNonce={externalPresetNonce} marginControl={marginControl}
        >
          {assetsSection}
        </AccountAssetComposer>
      ) : assetsSection}
      {canManage && (
        <AccountCardModals
          accountId={account.id} dueDay={account.dueDay} commercialTerms={account.commercialTerms} hasUnsavedTerms={Boolean(marginControl.isDirty)}
          products={products} editModal={editModal} deleteModal={deleteModal}
          replacementAsset={replacementAsset} assignAsset={assignAsset} requestAsset={requestAsset}
          kitShipmentTarget={kitShipmentTarget} renameKitTarget={renameKitTarget} requestRouting={requestRouting}
          onCloseReplacement={() => setReplacementAsset(null)} onCloseAssign={() => setAssignAsset(null)}
          onCloseRequest={() => setRequestAsset(null)} onCloseKitShipment={() => setKitShipmentTarget(null)} onCloseRenameKit={() => setRenameKitTarget(null)}
        />
      )}
    </div>
  );
};
