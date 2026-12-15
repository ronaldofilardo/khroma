'use client';

import type { ModalMarginControl } from './hooks/useModalMarginControl';
import { ActivationPriceSummary } from './forms/ActivationPriceSummary';
import { ContractTermSelector } from './forms/ContractTermSelector';
import { MarginSummaryBlock } from './forms/MarginSummaryBlock';
import type { ComposerPreviewData } from './forms/composer-preview';

/** Seletor de prazo (24/36/48x) + faixa em 2 colunas: Resumo Suporte (esq.) e Margem Cliente (dir.). */
export function ComposerSummaryStrip({
  preview,
  marginControl,
}: {
  readonly preview: ComposerPreviewData;
  readonly marginControl: ModalMarginControl;
}) {
  return (
    <div className="mt-4 flex flex-col gap-3">
      <ContractTermSelector
        contractTermMonths={marginControl.contractTermMonths}
        isLocked={marginControl.isLocked}
        disabled={preview.disabled}
        onChange={marginControl.onContractTermChange}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-stretch">
        <ActivationPriceSummary
          dueNow={preview.dueNow}
          dueLabel={`${preview.dueLabel} (${marginControl.contractTermMonths}x)`}
          rows={preview.rows}
          notice={preview.notice}
        />
        <MarginSummaryBlock
          marginControl={marginControl}
          equipmentAmount={preview.equipmentAmount}
          servicesAmount={preview.servicesAmount}
          crmAmount={preview.crmAmount}
          disabled={preview.disabled}
        />
      </div>
    </div>
  );
}
