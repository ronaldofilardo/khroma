'use client';

import type { FC } from 'react';
import { useState } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { AccountCardHeader } from './AccountCardHeader';
import { AccountAssetsList } from './AccountAssetsList';
import { LinkAssetModal } from './modals/LinkAssetModal';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
import { ReplaceEquipmentModal } from './modals/ReplaceEquipmentModal';
import { AssetShipmentModals } from './modals/AssetShipmentModals';
import { Button } from '@/design-system/primitives/button';
import { useLinkAssetModal } from './hooks/useLinkAssetModal';
import { useEditAssetModal } from './hooks/useEditAssetModal';
import { useDeleteAssetModal } from './hooks/useDeleteAssetModal';

export interface AccountCardProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly canManage: boolean;
  readonly showAccountName?: boolean;
  readonly requestRouting?: { readonly destination: string; readonly targetName: string } | null;
}

export const AccountCard: FC<AccountCardProps> = ({
  account,
  products,
  canManage,
  showAccountName = true,
  requestRouting = null,
}) => {
  const [replacementAsset, setReplacementAsset] = useState<AccountDto['items'][number] | null>(null);
  const [assignAsset, setAssignAsset] = useState<AccountDto['items'][number] | null>(null);
  const [requestAsset, setRequestAsset] = useState<AccountDto['items'][number] | null>(null);
  const linkModal = useLinkAssetModal();
  const editModal = useEditAssetModal();
  const deleteModal = useDeleteAssetModal();

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <AccountCardHeader
        account={account}
        canManage={canManage}
        showAccountName={showAccountName}
      />

      <AccountAssetsList
        items={account.items}
        canManage={canManage}
        onEdit={editModal.open}
        onDelete={deleteModal.open}
        onReplace={setReplacementAsset}
        onAssignSerial={setAssignAsset}
        onRequestShipment={setRequestAsset}
      />

      {canManage && (
        <div className="mt-4 pt-3 border-t border-[var(--border-default)] flex items-center justify-between">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={linkModal.open}
          >
            + Vincular Equipamento ou Serviço
          </Button>

          <LinkAssetModal
            account={account}
            products={products}
            isOpen={linkModal.isOpen}
            onClose={linkModal.close}
            onSuccess={linkModal.close}
          />

          <EditAssetModal
            asset={editModal.asset}
            isOpen={editModal.isOpen}
            onClose={editModal.close}
            onSuccess={editModal.close}
          />

          <ConfirmDeleteModal
            asset={deleteModal.asset}
            childCount={deleteModal.childCount}
            isOpen={deleteModal.isOpen}
            onClose={deleteModal.close}
            onSuccess={deleteModal.close}
          />

          <ReplaceEquipmentModal
            accountId={account.id}
            products={products}
            asset={replacementAsset}
            isOpen={replacementAsset !== null}
            onClose={() => setReplacementAsset(null)}
          />

          <AssetShipmentModals
            assignAsset={assignAsset}
            requestAsset={requestAsset}
            routing={requestRouting}
            onCloseAssign={() => setAssignAsset(null)}
            onCloseRequest={() => setRequestAsset(null)}
          />
        </div>
      )}
    </div>
  );
};
