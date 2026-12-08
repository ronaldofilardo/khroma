'use client';

import type { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { useLinkAssetModal } from '../hooks/useLinkAssetModal';
import type { useAssetActions } from '../hooks/useAssetActions';
import { EquipmentKitForm } from '../forms/EquipmentKitForm';
import { NonKhromaAssetForm } from '../forms/NonKhromaAssetForm';
import { CatalogAssetForm } from '../forms/CatalogAssetForm';
import { AddServicesForm } from '../forms/AddServicesForm';

/** Conteúdo da aba ativa: kit, catálogo homologado, serviços ou Não Khroma. */
export function LinkAssetTabContent({
  activeTab,
  account,
  products,
  generalServices,
  parentEquipments,
  hasEligibleUse,
  crmLicensePrice,
  linkModal,
  actions,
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
  readonly actions: ReturnType<typeof useAssetActions>;
  readonly onClose: () => void;
  readonly onSuccess: () => void;
}) {
  if (activeTab === 'kit') {
    return (
      <EquipmentKitForm account={account} products={products} onCancel={onClose} onSuccess={onSuccess} />
    );
  }
  if (activeTab === 'services') {
    return (
      <AddServicesForm
        accountId={account.id}
        accountItems={account.items}
        parentEquipments={parentEquipments}
        products={products}
        generalServices={generalServices}
        actionState={actions.addAccountServices.state}
        actionPending={actions.addAccountServices.pending}
        onSubmit={actions.addAccountServices.submit}
        onCancel={onClose}
      />
    );
  }
  if (activeTab === 'non-khroma') {
    const req = actions.requestNonKhromaEquipment;
    return (
      <NonKhromaAssetForm
        accountId={account.id}
        generalServices={generalServices}
        hasEligibleUse={hasEligibleUse}
        crmLicensePrice={crmLicensePrice}
        actionState={req.state}
        actionPending={req.pending}
        onSubmit={req.submit}
        onCancel={onClose}
        disabled={req.pending}
      />
    );
  }
  const create = actions.createContractItem;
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
      onSubmit={create.submit}
      actionState={create.state}
      actionPending={create.pending}
      onCancel={onClose}
      disabled={create.pending}
    />
  );
}
