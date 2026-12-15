'use client';

import { useEffect } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { useLinkAssetModal } from './hooks/useLinkAssetModal';
import { useAssetActions } from './hooks/useAssetActions';
import type { ModalMarginControl } from './hooks/useModalMarginControl';
import type { ComposerPreviewData } from './forms/composer-preview';
import { deriveLinkModalData } from './modals/link-asset-modal-derived';
import { LinkAssetTabContent } from './modals/link-asset-tab-content';

type Props = {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly linkModal: ReturnType<typeof useLinkAssetModal>;
  readonly marginControl: ModalMarginControl;
  readonly preferredKitId?: string | null;
  readonly preferredParentId?: string | null;
  readonly onPreviewChange: (preview: ComposerPreviewData) => void;
  readonly onSubmitted: (message: string) => void;
  readonly onResetForm: () => void;
};

export function ComposerFormHost({
  account, products, linkModal, marginControl, preferredKitId, preferredParentId,
  onPreviewChange, onSubmitted, onResetForm,
}: Props) {
  const actions = useAssetActions();
  const derived = deriveLinkModalData(account, products);
  const succeededMessage =
    actions.createContractItem.state.message && actions.createContractItem.state.ok
      ? actions.createContractItem.state.message
      : actions.requestNonKhromaEquipment.state.ok
        ? actions.requestNonKhromaEquipment.state.message
        : actions.addAccountServices.state.ok
          ? actions.addAccountServices.state.message
          : null;

  useEffect(() => {
    if (succeededMessage) onSubmitted(succeededMessage);
  }, [succeededMessage, onSubmitted]);

  return (
    <LinkAssetTabContent
      activeTab={linkModal.state.activeTab} account={account} products={products}
      generalServices={derived.generalServices} parentEquipments={derived.serviceEligibleParents}
      hasEligibleUse={derived.hasEligibleUse} crmLicensePrice={derived.crmLicensePrice}
      linkModal={linkModal} actions={actions} marginControl={marginControl}
      preferredKitId={preferredKitId} preferredParentId={preferredParentId}
      onPreviewChange={onPreviewChange} onResetForm={onResetForm}
      onKitSuccess={() => onSubmitted('Kit e margens atualizados na conta com sucesso.')}
    />
  );
}
