'use client';

import dynamic from 'next/dynamic';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { useLinkAssetModal } from '../hooks/useLinkAssetModal';
import type { useAssetActions } from '../hooks/useAssetActions';
import type { ModalMarginControl } from '../hooks/useModalMarginControl';
import type { ComposerPreviewData } from '../forms/composer-preview';
import { EquipmentKitForm } from '../forms/EquipmentKitForm';

const FormSkeleton = () => (
  <div className="h-48 animate-pulse rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)]" />
);
const NonKhromaAssetForm = dynamic(() => import('../forms/NonKhromaAssetForm').then((mod) => mod.NonKhromaAssetForm), { loading: FormSkeleton });
const CatalogAssetForm = dynamic(() => import('../forms/CatalogAssetForm').then((mod) => mod.CatalogAssetForm), { loading: FormSkeleton });
const AddServicesForm = dynamic(() => import('../forms/AddServicesForm').then((mod) => mod.AddServicesForm), { loading: FormSkeleton });

type TabContentProps = {
  readonly activeTab: ReturnType<typeof useLinkAssetModal>['state']['activeTab'];
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly generalServices: readonly ProductOptionDto[];
  readonly parentEquipments: readonly AccountDto['items'][number][];
  readonly hasEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly linkModal: ReturnType<typeof useLinkAssetModal>;
  readonly actions: ReturnType<typeof useAssetActions>;
  readonly marginControl: ModalMarginControl;
  readonly preferredKitId?: string | null;
  readonly preferredParentId?: string | null;
  readonly onPreviewChange: (preview: ComposerPreviewData) => void;
  readonly onResetForm: () => void;
  readonly onKitSuccess: () => void;
};

/** Conteúdo da aba ativa: kit, catálogo homologado, serviços ou Não Khroma. */
export function LinkAssetTabContent({
  activeTab, account, products, generalServices, parentEquipments,
  hasEligibleUse, crmLicensePrice, linkModal, actions, marginControl,
  preferredKitId, preferredParentId, onPreviewChange, onResetForm, onKitSuccess,
}: TabContentProps) {
  if (activeTab === 'kit') {
    return (
      <EquipmentKitForm
        account={account} products={products} marginControl={marginControl}
        preferredKitId={preferredKitId} onPreviewChange={onPreviewChange}
        onCancel={onResetForm} onSuccess={onKitSuccess}
      />
    );
  }
  if (activeTab === 'services') {
    return (
      <AddServicesForm
        accountId={account.id} accountItems={account.items} parentEquipments={parentEquipments}
        preferredParentId={preferredParentId} products={products} generalServices={generalServices}
        hasEligibleUse={hasEligibleUse} crmLicensePrice={crmLicensePrice}
        actionState={actions.addAccountServices.state} actionPending={actions.addAccountServices.pending}
        marginControl={marginControl} onPreviewChange={onPreviewChange}
        onSubmit={actions.addAccountServices.submit} onCancel={onResetForm}
      />
    );
  }
  if (activeTab === 'non-khroma') {
    const req = actions.requestNonKhromaEquipment;
    return (
      <NonKhromaAssetForm
        accountId={account.id} generalServices={generalServices} hasEligibleUse={hasEligibleUse}
        crmLicensePrice={crmLicensePrice} actionState={req.state} actionPending={req.pending}
        marginControl={marginControl} onPreviewChange={onPreviewChange}
        onSubmit={req.submit} onCancel={onResetForm} disabled={req.pending}
      />
    );
  }
  const create = actions.createContractItem;
  return (
    <CatalogAssetForm
      accountId={account.id} products={products} parentEquipments={parentEquipments}
      hasEligibleUse={hasEligibleUse} selectedProductId={linkModal.state.selectedProductId}
      onProductChange={linkModal.setSelectedProductId} serialNumberInput={linkModal.state.serialNumberInput}
      onSerialNumberChange={linkModal.setSerialNumberInput} descriptionInput={linkModal.state.descriptionInput}
      onDescriptionChange={linkModal.setDescriptionInput} selectedServiceIds={linkModal.state.selectedServiceIds}
      onServiceIdsChange={linkModal.setSelectedServiceIds} onSubmit={create.submit}
      actionState={create.state} actionPending={create.pending} marginControl={marginControl}
      onPreviewChange={onPreviewChange} onCancel={onResetForm} disabled={create.pending}
    />
  );
}
