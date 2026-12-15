'use client';

import type { FC } from 'react';
import { useMemo, useState } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { AccountCardHeader } from './AccountCardHeader';
import { AccountAssetsList } from './AccountAssetsList';
import { AccountAssetComposer } from './AccountAssetComposer';
import { AccountCardModals } from './AccountCardModals';
import type { LinkAssetPreset } from './hooks/useLinkAssetModal';
import { useEditAssetModal } from './hooks/useEditAssetModal';
import { useDeleteAssetModal } from './hooks/useDeleteAssetModal';

export interface AccountCardProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly canManage: boolean;
  readonly showAccountName?: boolean;
  readonly requestRouting?: { readonly destination: string; readonly targetName: string } | null;
  readonly initialComposerPreset?: LinkAssetPreset;
}

export const AccountCard: FC<AccountCardProps> = ({
  account, products, canManage, showAccountName = true, requestRouting = null, initialComposerPreset,
}) => {
  const [replacementAsset, setReplacementAsset] = useState<AccountDto['items'][number] | null>(null);
  const [assignAsset, setAssignAsset] = useState<AccountDto['items'][number] | null>(null);
  const [requestAsset, setRequestAsset] = useState<AccountDto['items'][number] | null>(null);
  const [preferredKitId, setPreferredKitId] = useState<string | null>(null);
  const [preferredParentId, setPreferredParentId] = useState<string | null>(null);
  const [focusTab, setFocusTab] = useState<'kit' | 'services'>('kit');
  const [focusNonce, setFocusNonce] = useState(0);
  const editModal = useEditAssetModal();
  const deleteModal = useDeleteAssetModal();
  const serviceEligibleProductIds = useMemo(
    () => new Set(products.filter((prod) => prod.associatedServices.length > 0).map((prod) => prod.id)),
    [products],
  );

  const assetsSection = (
    <div className="mt-4 border-t border-[var(--border-default)] pt-4">
      <AccountAssetsList
        items={account.items} canManage={canManage}
        serviceEligibleProductIds={serviceEligibleProductIds}
        onEdit={editModal.open} onDelete={deleteModal.open} onReplace={setReplacementAsset}
        onAssignSerial={setAssignAsset} onRequestShipment={setRequestAsset}
        onAddToKit={(kitId) => {
          setPreferredKitId(kitId); setFocusTab('kit'); setFocusNonce((cur) => cur + 1);
        }}
        onAddServiceForHardware={(hardwareId) => {
          setPreferredParentId(hardwareId); setFocusTab('services'); setFocusNonce((cur) => cur + 1);
        }}
      />
    </div>
  );

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <AccountCardHeader account={account} canManage={canManage} showAccountName={showAccountName} />
      {canManage ? (
        <AccountAssetComposer
          account={account} products={products} preferredKitId={preferredKitId}
          preferredParentId={preferredParentId} focusTab={focusTab} focusNonce={focusNonce}
          initialPreset={initialComposerPreset}
        >
          {assetsSection}
        </AccountAssetComposer>
      ) : (
        assetsSection
      )}
      {canManage && (
        <AccountCardModals
          accountId={account.id} products={products} editModal={editModal} deleteModal={deleteModal}
          replacementAsset={replacementAsset} assignAsset={assignAsset} requestAsset={requestAsset}
          requestRouting={requestRouting} onCloseReplacement={() => setReplacementAsset(null)}
          onCloseAssign={() => setAssignAsset(null)} onCloseRequest={() => setRequestAsset(null)}
        />
      )}
    </div>
  );
};
