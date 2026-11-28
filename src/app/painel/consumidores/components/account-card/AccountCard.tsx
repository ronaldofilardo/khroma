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
import { Button } from '@/design-system/primitives/button';
import { useLinkAssetModal } from './hooks/useLinkAssetModal';
import { useEditAssetModal } from './hooks/useEditAssetModal';
import { useDeleteAssetModal } from './hooks/useDeleteAssetModal';

export interface AccountCardProps {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly canManage: boolean;
}

export const AccountCard: FC<AccountCardProps> = ({
  account,
  products,
  canManage,
}) => {
  const [replacementAsset, setReplacementAsset] =
    useState<AccountDto['items'][number] | null>(null);
  const linkModal = useLinkAssetModal();
  const editModal = useEditAssetModal();
  const deleteModal = useDeleteAssetModal();

  const handleEdit = (asset: AccountDto['items'][number]) => {
    editModal.open(asset);
  };

  const handleDelete = (asset: AccountDto['items'][number], childCount: number) => {
    deleteModal.open(asset, childCount);
  };

  const handleToggle = () => {
    // Toggle is handled by ToggleAssetButton directly
  };

  const handleLinkSuccess = () => {
    linkModal.close();
  };

  const handleEditSuccess = () => {
    editModal.close();
  };

  const handleDeleteSuccess = () => {
    deleteModal.close();
  };

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4">
      <AccountCardHeader account={account} canManage={canManage} />

      <AccountAssetsList
        items={account.items}
        canManage={canManage}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onReplace={setReplacementAsset}
        onToggle={handleToggle}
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
            onSuccess={handleLinkSuccess}
          />

          <EditAssetModal
            asset={editModal.asset}
            isOpen={editModal.isOpen}
            onClose={editModal.close}
            onSuccess={handleEditSuccess}
          />

          <ConfirmDeleteModal
            asset={deleteModal.asset}
            childCount={deleteModal.childCount}
            isOpen={deleteModal.isOpen}
            onClose={deleteModal.close}
            onSuccess={handleDeleteSuccess}
          />

          <ReplaceEquipmentModal
            accountId={account.id}
            products={products}
            asset={replacementAsset}
            isOpen={replacementAsset !== null}
            onClose={() => setReplacementAsset(null)}
          />
        </div>
      )}
    </div>
  );
};