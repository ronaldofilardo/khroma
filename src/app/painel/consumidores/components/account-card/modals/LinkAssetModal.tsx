'use client';

import { useEffect, type FC } from 'react';
import { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { ModalBase } from './ModalBase';
import { CatalogAssetForm } from '../forms/CatalogAssetForm';
import { NonKhromaAssetForm } from '../forms/NonKhromaAssetForm';
import { EquipmentComboForm } from '../forms/EquipmentComboForm';
import { useLinkAssetModal } from '../hooks/useLinkAssetModal';
import { useAssetActions } from '../hooks/useAssetActions';

export const LinkAssetModal: FC<LinkAssetModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <LinkAssetModalContent {...props} />;
};

const LinkAssetModalContent: FC<LinkAssetModalProps> = ({
  account,
  products,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const linkModal = useLinkAssetModal();
  const { createContractItem, requestNonKhromaEquipment } = useAssetActions();

  useEffect(() => {
    if (createContractItem.state.ok || requestNonKhromaEquipment.state.ok) {
      linkModal.close();
      onClose();
    }
  }, [
    createContractItem.state.ok,
    requestNonKhromaEquipment.state.ok,
    linkModal.close,
    onClose,
  ]);

  const generalServices = products.filter(
    (product) => !product.isHardware && product.code !== 'KMS-0101',
  );
  const crmLicensePrice =
    products.find((product) => product.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const parentEquipments = account.items.filter(
    (asset) =>
      asset.parentItemId === null &&
      asset.isHardware &&
      asset.replacedByItemId === null,
  );
  const activeParentIds = new Set(parentEquipments
    .filter((asset) => asset.status === 'LIGADO' && asset.productActive)
    .map((asset) => asset.id));
  const hasEligibleUse = account.items.some((asset) =>
    asset.productCode !== 'KMS-0101' &&
    asset.status === 'LIGADO' &&
    asset.productActive &&
    (asset.parentItemId === null || activeParentIds.has(asset.parentItemId)));
  const handleClose = () => closeModal(linkModal.close, onClose);
  const handleSuccess = () => {
    closeModal(linkModal.close, onClose);
    onSuccess?.();
  };

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={handleClose}
      title={`Equipamentos & Serviços — ${account.name}`}
      description="Configure os itens e confira o valor estimado antes de ativar. Equipamentos de terceiros só entram na cobrança após homologação."
      size="5xl"
    >
      <LinkAssetModalBody
        account={account}
        products={products}
        generalServices={generalServices}
        parentEquipments={parentEquipments}
        hasEligibleUse={hasEligibleUse}
        crmLicensePrice={crmLicensePrice}
        linkModal={linkModal}
        createContractItem={createContractItem}
        requestNonKhromaEquipment={requestNonKhromaEquipment}
        onClose={handleClose}
        onSuccess={handleSuccess}
      />
    </ModalBase>
  );
};

function closeModal(close: () => void, onClose: () => void): void {
  close();
  onClose();
}

function LinkAssetModalBody({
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
  return (
    <div className="flex flex-col gap-4">
      <LinkAssetTabs activeTab={linkModal.state.activeTab} setActiveTab={linkModal.setActiveTab} productCount={products.length} />
      <LinkAssetTabContent
        activeTab={linkModal.state.activeTab}
        account={account}
        products={products}
        generalServices={generalServices}
        parentEquipments={parentEquipments}
        hasEligibleUse={hasEligibleUse}
        crmLicensePrice={crmLicensePrice}
        linkModal={linkModal}
        createContractItem={createContractItem}
        requestNonKhromaEquipment={requestNonKhromaEquipment}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </div>
  );
}

function LinkAssetTabs({
  activeTab,
  setActiveTab,
  productCount,
}: {
  readonly activeTab: ReturnType<typeof useLinkAssetModal>['state']['activeTab'];
  readonly setActiveTab: ReturnType<typeof useLinkAssetModal>['setActiveTab'];
  readonly productCount: number;
}) {
  const tabs = [
    { id: 'combo' as const, label: 'Combo persistente' },
    { id: 'catalog' as const, label: `Catálogo Homologado (${productCount})` },
    { id: 'non-khroma' as const, label: '+ Novo Equipamento Não Khroma' },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-default)] pb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setActiveTab(tab.id)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            activeTab === tab.id
              ? tab.id === 'non-khroma'
                ? 'bg-amber-600 text-white'
                : 'bg-[var(--color-primary)] text-white'
              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function LinkAssetTabContent({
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