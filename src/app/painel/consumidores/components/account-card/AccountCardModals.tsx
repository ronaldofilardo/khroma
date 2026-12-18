'use client';

import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { AccountCommercialTermsDto } from '@/app/painel/consumidores/margin-dto';
import { EditAssetModal } from './modals/EditAssetModal';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
import { ReplaceEquipmentModal } from './modals/ReplaceEquipmentModal';
import { AssetShipmentModals } from './modals/AssetShipmentModals';
import { RequestKitShipmentModal } from './modals/RequestKitShipmentModal';
import { RenameKitModal } from './modals/RenameKitModal';
import type { useEditAssetModal } from './hooks/useEditAssetModal';
import type { useDeleteAssetModal } from './hooks/useDeleteAssetModal';

type AssetEntry = AccountDto['items'][number];

type Props = {
  readonly accountId: string;
  readonly dueDay?: number;
  readonly commercialTerms?: AccountCommercialTermsDto;
  readonly hasUnsavedTerms?: boolean;
  readonly products: readonly ProductOptionDto[];
  readonly editModal: ReturnType<typeof useEditAssetModal>;
  readonly deleteModal: ReturnType<typeof useDeleteAssetModal>;
  readonly replacementAsset: AssetEntry | null;
  readonly assignAsset: AssetEntry | null;
  readonly requestAsset: AssetEntry | null;
  readonly kitShipmentTarget: { readonly kitName: string; readonly assets: readonly AssetEntry[] } | null;
  readonly renameKitTarget: { readonly id: string; readonly name: string } | null;
  readonly requestRouting: { readonly destination: string; readonly targetName: string } | null;
  readonly onCloseReplacement: () => void;
  readonly onCloseAssign: () => void;
  readonly onCloseRequest: () => void;
  readonly onCloseKitShipment: () => void;
  readonly onCloseRenameKit: () => void;
};

export function AccountCardModals({
  accountId, dueDay = 10, commercialTerms, hasUnsavedTerms = false, products, editModal, deleteModal, replacementAsset, assignAsset, requestAsset,
  kitShipmentTarget, renameKitTarget, requestRouting, onCloseReplacement, onCloseAssign, onCloseRequest,
  onCloseKitShipment, onCloseRenameKit,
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
        dueDay={dueDay} commercialTerms={commercialTerms} hasUnsavedTerms={hasUnsavedTerms}
        onCloseAssign={onCloseAssign} onCloseRequest={onCloseRequest}
      />
      <RequestKitShipmentModal
        kitName={kitShipmentTarget?.kitName ?? ''}
        assets={kitShipmentTarget?.assets ?? []}
        routing={requestRouting}
        dueDay={dueDay}
        commercialTerms={commercialTerms}
        hasUnsavedTerms={hasUnsavedTerms}
        isOpen={kitShipmentTarget !== null}
        onClose={onCloseKitShipment}
      />
      <RenameKitModal
        kit={renameKitTarget}
        isOpen={renameKitTarget !== null}
        onClose={onCloseRenameKit}
      />
    </>
  );
}
