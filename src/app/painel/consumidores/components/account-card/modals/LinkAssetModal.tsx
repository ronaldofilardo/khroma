'use client';

import { useEffect, type FC } from 'react';
import { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card';
import { ModalBase } from './ModalBase';
import { CatalogAssetForm } from '../forms/CatalogAssetForm';
import { NonKhromaAssetForm } from '../forms/NonKhromaAssetForm';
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
}) => {
  const linkModal = useLinkAssetModal();
  const { createContractItem, requestNonKhromaEquipment } = useAssetActions();

  useEffect(() => {
    if (createContractItem.state.ok || requestNonKhromaEquipment.state.ok) {
      linkModal.close();
      onClose();
    }
  }, [createContractItem.state.ok, requestNonKhromaEquipment.state.ok, linkModal, onClose]);

  const generalServices = products.filter((product) => !product.isHardware);
  const parentEquipments = account.items.filter((asset) => asset.parentItemId === null);
  const crmProduct = products.find((prod) => prod.code === 'KMS-0101');
  const hasCrmService = account.items.some(
    (asset) =>
      (crmProduct !== undefined && asset.productId === crmProduct.id) ||
      asset.productLabel.toLowerCase().includes('app') ||
      asset.description.toLowerCase().includes('crm'),
  );

  const handleCatalogSubmit = (data: Parameters<typeof createContractItem.submit>[0]) => {
    createContractItem.submit(data);
  };

  const handleNonKhromaSubmit = (data: Parameters<typeof requestNonKhromaEquipment.submit>[0]) => {
    requestNonKhromaEquipment.submit(data);
  };

  const handleClose = () => {
    linkModal.close();
    onClose();
  };

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={handleClose}
      title={`Equipamentos & Serviços — ${account.name}`}
      description="Vincule um produto do catálogo oficial ou cadastre um equipamento não Khroma para homologação do suporte."
      size="2xl"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 border-b border-[var(--border-default)] pb-2">
          <button
            type="button"
            onClick={() => linkModal.setActiveTab('catalog')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              linkModal.state.activeTab === 'catalog'
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)]'
            }`}
          >
            Catálogo Homologado ({products.length})
          </button>
          <button
            type="button"
            onClick={() => linkModal.setActiveTab('non-khroma')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              linkModal.state.activeTab === 'non-khroma'
                ? 'bg-amber-600 text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)]'
            }`}
          >
            + Novo Equipamento Não Khroma
          </button>
        </div>

        {linkModal.state.activeTab === 'catalog' && (
          <CatalogAssetForm
            accountId={account.id}
            products={products}
            parentEquipments={parentEquipments}
            hasCrmService={hasCrmService}
            selectedProductId={linkModal.state.selectedProductId}
            onProductChange={linkModal.setSelectedProductId}
            serialNumberInput={linkModal.state.serialNumberInput}
            onSerialNumberChange={linkModal.setSerialNumberInput}
            descriptionInput={linkModal.state.descriptionInput}
            onDescriptionChange={linkModal.setDescriptionInput}
            selectedServiceIds={linkModal.state.selectedServiceIds}
            onServiceIdsChange={linkModal.setSelectedServiceIds}
            onSubmit={handleCatalogSubmit}
            disabled={createContractItem.pending}
          />
        )}

        {linkModal.state.activeTab === 'non-khroma' && (
          <NonKhromaAssetForm
            accountId={account.id}
            generalServices={generalServices}
            onSubmit={handleNonKhromaSubmit}
            disabled={requestNonKhromaEquipment.pending}
          />
        )}
      </div>
    </ModalBase>
  );
};