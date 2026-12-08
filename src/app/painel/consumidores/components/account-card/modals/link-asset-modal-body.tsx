'use client';

import type { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { useLinkAssetModal } from '../hooks/useLinkAssetModal';
import type { useAssetActions } from '../hooks/useAssetActions';
import { LinkAssetTabs } from './link-asset-tabs';
import { LinkAssetTabContent } from './link-asset-tab-content';

/** Corpo do modal: abas e conteúdo da aba ativa. */
export function LinkAssetModalBody({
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
  return (
    <div className="flex flex-col gap-4">
      <LinkAssetTabs
        activeTab={linkModal.state.activeTab}
        setActiveTab={linkModal.setActiveTab}
        productCount={products.length}
      />
      <LinkAssetTabContent
        activeTab={linkModal.state.activeTab}
        account={account}
        products={products}
        generalServices={generalServices}
        parentEquipments={parentEquipments}
        hasEligibleUse={hasEligibleUse}
        crmLicensePrice={crmLicensePrice}
        linkModal={linkModal}
        actions={actions}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </div>
  );
}
