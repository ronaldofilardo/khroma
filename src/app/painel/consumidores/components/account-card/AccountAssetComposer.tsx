'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Text } from '@/design-system/typography/text';
import { useLinkAssetModal, type LinkAssetPreset } from './hooks/useLinkAssetModal';
import { useModalMarginControl } from './hooks/useModalMarginControl';
import { resolveEffectiveComposerPreview } from './forms/account-saved-totals';
import { resolveProductsForContractTerm } from './forms/resolve-term-products';
import { EMPTY_COMPOSER_PREVIEW, type ComposerPreviewData } from './forms/composer-preview';
import { ComposerSummaryStrip } from './ComposerSummaryStrip';
import { ComposerFormHost } from './ComposerFormHost';
import { LinkAssetTabs } from './modals/link-asset-tabs';

/** Faixa superior (Resumo | Margem) e área inline de composição de ativos/serviços. */
export function AccountAssetComposer({
  account, products, preferredKitId = null, preferredParentId = null,
  focusNonce = 0, focusTab = 'kit', initialPreset, children,
}: {
  readonly account: AccountDto;
  readonly products: readonly ProductOptionDto[];
  readonly preferredKitId?: string | null;
  readonly preferredParentId?: string | null;
  readonly focusNonce?: number;
  readonly focusTab?: 'kit' | 'services' | 'catalog' | 'non-khroma';
  readonly initialPreset?: LinkAssetPreset;
  readonly children?: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const linkModal = useLinkAssetModal(initialPreset);
  const marginControl = useModalMarginControl(account.dueDay, account.commercialTerms);
  const [preview, setPreview] = useState<ComposerPreviewData>(EMPTY_COMPOSER_PREVIEW);
  const [formVersion, setFormVersion] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const { reset, setActiveTab } = linkModal;

  useEffect(() => {
    if (focusNonce <= 0) return;
    setActiveTab(focusTab);
    setFormVersion((ver) => ver + 1);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusNonce, focusTab, setActiveTab]);

  const handleSubmitted = useCallback((message: string) => {
    setLastFeedback(message); reset(); setPreview(EMPTY_COMPOSER_PREVIEW); setFormVersion((ver) => ver + 1);
  }, [reset]);

  const handleReset = useCallback(() => {
    setLastFeedback(null); reset(); setPreview(EMPTY_COMPOSER_PREVIEW); setFormVersion((ver) => ver + 1);
  }, [reset]);

  const termProducts = resolveProductsForContractTerm(products, marginControl.contractTermMonths);

  return (
    <>
      <ComposerSummaryStrip preview={resolveEffectiveComposerPreview(account, termProducts, preview)} marginControl={marginControl} />
      {children}
      <section ref={sectionRef} className="mt-6 border-t border-[var(--border-default)] pt-5">
        <Text variant="caption" tone="secondary" className="mb-3 block">
          Adicionar ou evoluir equipamentos, kits e serviços desta conta com margem aplicada em tempo real.
        </Text>
        {lastFeedback && <div className="mb-3"><FormFeedback ok message={lastFeedback} /></div>}
        <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-inset)] p-4">
          <LinkAssetTabs activeTab={linkModal.state.activeTab} setActiveTab={(tab) => { setLastFeedback(null); setPreview(EMPTY_COMPOSER_PREVIEW); setActiveTab(tab); }} productCount={termProducts.length} />
          <ComposerFormHost
            key={formVersion} account={account} products={termProducts} linkModal={linkModal}
            marginControl={marginControl} preferredKitId={preferredKitId} preferredParentId={preferredParentId}
            onPreviewChange={setPreview} onSubmitted={handleSubmitted} onResetForm={handleReset}
          />
        </div>
      </section>
    </>
  );
}
