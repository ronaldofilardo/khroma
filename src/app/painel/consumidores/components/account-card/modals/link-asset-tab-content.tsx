'use client';

import type { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { useLinkAssetModal } from '../hooks/useLinkAssetModal';
import type { useAssetActions } from '../hooks/useAssetActions';
import { EquipmentComboForm } from '../forms/EquipmentComboForm';
import { NonKhromaAssetForm } from '../forms/NonKhromaAssetForm';
import { CatalogAssetForm } from '../forms/CatalogAssetForm';

/** Conteúdo da aba ativa: combo, catálogo homologado ou equipamento Não Khroma. */
export function LinkAssetTabContent({
  activeTab,
  account,
  products,
  generalServices,
  parentEquipments,
  hasEligibleUse,
  crmLicensePrice,
  linkModal,
  createContractItem,
  requestNonKhromaEquipment,
  onClose,
  onSuccess,
}: {
  readonly activeTab: ReturnType<typeof useLinkAssetModal>['state']['activeTab'];
  readonly account: LinkAssetModalProps['account'];
  readonly products: LinkAssetModalProps['products'];
  readonly generalServices: readonly ProductOptionDto[];
  readonly parentEquipments: readonly LinkAssetModalProps['account']['items'][number][];
  readonly hasEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly linkModal: ReturnType<typeof useLinkAssetModal>;
  readonly createContractItem: ReturnType<typeof useAssetActions>['createContractItem'];
  readonly requestNonKhromaEquipment: ReturnType<typeof useAssetActions>['requestNonKhromaEquipment'];
  readonly onClose: () => void;
  readonly onSuccess: () => void;
}) {
  if (activeTab === 'combo') {
    return (
      <EquipmentComboForm
        account={account}
        products={products}
        onCancel={onClose}
        onSuccess={onSuccess}
      />
    );
  }
  if (activeTab === 'non-khroma') {
    return (
      <NonKhromaAssetForm
        accountId={account.id}
        generalServices={generalServices}
        hasEligibleUse={hasEligibleUse}
        crmLicensePrice={crmLicensePrice}
        actionState={requestNonKhromaEquipment.state}
        actionPending={requestNonKhromaEquipment.pending}
        onSubmit={requestNonKhromaEquipment.submit}
        onCancel={onClose}
        disabled={requestNonKhromaEquipment.pending}
      />
    );
  }
  return (
    <CatalogAssetForm
      accountId={account.id}
      products={products}
      parentEquipments={parentEquipments}
      hasEligibleUse={hasEligibleUse}
      selectedProductId={linkModal.state.selectedProductId}
      onProductChange={linkModal.setSelectedProductId}
      serialNumberInput={linkModal.state.serialNumberInput}
      onSerialNumberChange={linkModal.setSerialNumberInput}
      descriptionInput={linkModal.state.descriptionInput}
      onDescriptionChange={linkModal.setDescriptionInput}
      selectedServiceIds={linkModal.state.selectedServiceIds}
      onServiceIdsChange={linkModal.setSelectedServiceIds}
      onSubmit={createContractItem.submit}
      actionState={createContractItem.state}
      actionPending={createContractItem.pending}
      onCancel={onClose}
      disabled={createContractItem.pending}
    />
  );
}
