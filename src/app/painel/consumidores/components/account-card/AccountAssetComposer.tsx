'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Text } from '@/design-system/typography/text';
import { useLinkAssetModal } from './hooks/useLinkAssetModal';
import { useAssetActions } from './hooks/useAssetActions';
import { useModalMarginControl, type ModalMarginControl } from './hooks/useModalMarginControl';
import { resolveEffectiveComposerPreview } from './forms/account-saved-totals';
import { resolveProductsForContractTerm } from './forms/resolve-term-products';
import { EMPTY_COMPOSER_PREVIEW, type ComposerPreviewData } from './forms/composer-preview';
import { ComposerSummaryStrip } from './ComposerSummaryStrip';
import { deriveLinkModalData } from './modals/link-asset-modal-derived';
import { LinkAssetTabs } from './modals/link-asset-tabs';
import { LinkAssetTabContent } from './modals/link-asset-tab-content';

type ComposerFormHostProps = {
  readonly account: AccountDto; readonly products: readonly ProductOptionDto[];
  readonly linkModal: ReturnType<typeof useLinkAssetModal>; readonly marginControl: ModalMarginControl;
  readonly preferredKitId?: string | null; readonly onPreviewChange: (preview: ComposerPreviewData) => void;
  readonly onSubmitted: (message: string) => void; readonly onResetForm: () => void;
};

function ComposerFormHost({
  account, products, linkModal, marginControl, preferredKitId, onPreviewChange, onSubmitted, onResetForm,
}: ComposerFormHostProps) {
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
      preferredKitId={preferredKitId} onPreviewChange={onPreviewChange}
      onResetForm={onResetForm} onKitSuccess={() => onSubmitted('Kit e margens atualizados na conta com sucesso.')}
    />
  );
}

/** Faixa superior (Resumo | Margem) e área inline de composição de ativos/serviços. */
export function AccountAssetComposer({
  account, products, preferredKitId = null, focusNonce = 0,
}: {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly preferredKitId?: string | null;
  readonly focusNonce?: number;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const linkModal = useLinkAssetModal();
  const marginControl = useModalMarginControl(account.dueDay, account.commercialTerms);
  const [preview, setPreview] = useState<ComposerPreviewData>(EMPTY_COMPOSER_PREVIEW);
  const [formVersion, setFormVersion] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const { reset, setActiveTab } = linkModal;

  useEffect(() => {
    if (focusNonce <= 0) return;
    setActiveTab('kit');
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [focusNonce, setActiveTab]);

  const handleSubmitted = useCallback((message: string) => {
    setLastFeedback(message); reset(); setPreview(EMPTY_COMPOSER_PREVIEW); setFormVersion((ver) => ver + 1);
  }, [reset]);

  const handleReset = useCallback(() => {
    setLastFeedback(null); reset(); setPreview(EMPTY_COMPOSER_PREVIEW); setFormVersion((ver) => ver + 1);
  }, [reset]);

  const termProducts = resolveProductsForContractTerm(products, marginControl.contractTermMonths);

  return (
    <section ref={sectionRef}>
      <ComposerSummaryStrip preview={resolveEffectiveComposerPreview(account, termProducts, preview)} marginControl={marginControl} />
      <Text variant="caption" tone="secondary" className="mt-4 mb-3 block">
        Adicionar ou evoluir equipamentos, kits e serviços desta conta com margem aplicada em tempo real.
      </Text>
      {lastFeedback && <div className="mb-3"><FormFeedback ok message={lastFeedback} /></div>}
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-inset)] p-4">
        <LinkAssetTabs activeTab={linkModal.state.activeTab} setActiveTab={(tab) => { setLastFeedback(null); setPreview(EMPTY_COMPOSER_PREVIEW); setActiveTab(tab); }} productCount={termProducts.length} />
        <ComposerFormHost
          key={formVersion} account={account} products={termProducts} linkModal={linkModal}
          marginControl={marginControl} preferredKitId={preferredKitId}
          onPreviewChange={setPreview} onSubmitted={handleSubmitted} onResetForm={handleReset}
        />
      </div>
    </section>
  );
}
