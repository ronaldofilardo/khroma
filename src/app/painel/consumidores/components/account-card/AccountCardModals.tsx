'use client';

import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
import { ReplaceEquipmentModal } from './modals/ReplaceEquipmentModal';
import { AssetShipmentModals } from './modals/AssetShipmentModals';
import type { useEditAssetModal } from './hooks/useEditAssetModal';
import type { useDeleteAssetModal } from './hooks/useDeleteAssetModal';

type AssetEntry = AccountDto['items'][number];

type Props = {
  readonly accountId: string;
  readonly products: readonly ProductOptionDto[];
  readonly editModal: ReturnType<typeof useEditAssetModal>;
  readonly deleteModal: ReturnType<typeof useDeleteAssetModal>;
  readonly replacementAsset: AssetEntry | null;
  readonly assignAsset: AssetEntry | null;
  readonly requestAsset: AssetEntry | null;
  readonly requestRouting: { readonly destination: string; readonly targetName: string } | null;
  readonly onCloseReplacement: () => void;
  readonly onCloseAssign: () => void;
  readonly onCloseRequest: () => void;
};

export function AccountCardModals({
  accountId, products, editModal, deleteModal, replacementAsset, assignAsset, requestAsset,
  requestRouting, onCloseReplacement, onCloseAssign, onCloseRequest,
}: Props) {
  return (
    <>
      <EditAssetModal
        asset={editModal.asset} isOpen={editModal.isOpen}
        onClose={editModal.close} onSuccess={editModal.close}
      />
      <ConfirmDeleteModal
        asset={deleteModal.asset} childCount={deleteModal.childCount} isOpen={deleteModal.isOpen}
        onClose={deleteModal.close} onSuccess={deleteModal.close}
      />
      <ReplaceEquipmentModal
        accountId={accountId} products={products} asset={replacementAsset}
        isOpen={replacementAsset !== null} onClose={onCloseReplacement}
      />
      <AssetShipmentModals
        assignAsset={assignAsset} requestAsset={requestAsset} routing={requestRouting}
        onCloseAssign={onCloseAssign} onCloseRequest={onCloseRequest}
      />
    </>
  );
}
