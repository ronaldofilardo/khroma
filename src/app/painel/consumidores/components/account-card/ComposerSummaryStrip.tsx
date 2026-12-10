'use client';

import type { ModalMarginControl } from './hooks/useModalMarginControl';
import { ActivationPriceSummary } from './forms/ActivationPriceSummary';
import { MarginSummaryBlock } from './forms/MarginSummaryBlock';
import type { ComposerPreviewData } from './forms/composer-preview';

/** Faixa superior em 2 colunas: Resumo de valores (esq.) e Margem do Integrador (dir.). */
export function ComposerSummaryStrip({
  preview,
  marginControl,
}: {
  readonly preview: ComposerPreviewData;
  readonly marginControl: ModalMarginControl;
}) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
      <ActivationPriceSummary
        dueNow={preview.dueNow}
        dueLabel={preview.dueLabel}
        rows={preview.rows}
        notice={preview.notice}
      />
      <MarginSummaryBlock
        marginControl={marginControl}
        equipmentAmount={preview.equipmentAmount}
        servicesAmount={preview.servicesAmount}
        crmAmount={preview.crmAmount}
        showIncludeProducts={preview.showIncludeProducts}
        disabled={preview.disabled}
      />
    </div>
  );
}
