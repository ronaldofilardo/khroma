'use client';

import type { LinkAssetModalProps } from '@/app/painel/consumidores/types/account-card-props';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { useLinkAssetModal } from '../hooks/useLinkAssetModal';
import type { useAssetActions } from '../hooks/useAssetActions';
import { LinkAssetTabContent } from './link-asset-tab-content';

/** Corpo do modal: abas de combo/catálogo/Não Khroma e o conteúdo da aba ativa. */
export function LinkAssetModalBody({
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
    { id: 'combo' as const, label: 'Personalização persistente' },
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
