'use client';

import { useEffect, type FC } from 'react';
import { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { ModalBase } from './ModalBase';
import { LinkAssetModalBody } from './link-asset-modal-body';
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
      description="Configure os itens e confira o valor estimado da 1ª licença. A liberação da ativação acontece após a confirmação do pagamento. Equipamentos de terceiros só entram na cobrança após homologação."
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
