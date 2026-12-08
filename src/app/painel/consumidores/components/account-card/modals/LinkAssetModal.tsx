'use client';

import { useEffect, type FC } from 'react';
import { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import { ModalBase } from './ModalBase';
import { LinkAssetModalBody } from './link-asset-modal-body';
import { deriveLinkModalData } from './link-asset-modal-derived';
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
  const actions = useAssetActions();
  const { generalServices, crmLicensePrice, parentEquipments, hasEligibleUse } =
    deriveLinkModalData(account, products);

  const anyActionSucceeded =
    actions.createContractItem.state.ok ||
    actions.requestNonKhromaEquipment.state.ok ||
    actions.addAccountServices.state.ok;

  useEffect(() => {
    if (anyActionSucceeded) {
      linkModal.close();
      onClose();
    }
  }, [anyActionSucceeded, linkModal.close, onClose]);

  const handleClose = () => {
    linkModal.close();
    onClose();
  };
  const handleSuccess = () => {
    handleClose();
    onSuccess?.();
  };

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={handleClose}
      title={`Equipamentos & Serviços — ${account.name}`}
      description="Configure equipamentos e serviços da conta. A ativação da licença ocorre na lista da conta."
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
        actions={actions}
        onClose={handleClose}
        onSuccess={handleSuccess}
      />
    </ModalBase>
  );
};
