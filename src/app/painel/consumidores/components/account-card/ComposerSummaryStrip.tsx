'use client';

import type { ModalMarginControl } from './hooks/useModalMarginControl';
import { ActivationPriceSummary } from './forms/ActivationPriceSummary';
import { CommercialTermsSaveBar } from './forms/CommercialTermsSaveBar';
import { ContractTermSelector } from './forms/ContractTermSelector';
import { MarginSummaryBlock } from './forms/MarginSummaryBlock';
import type { ComposerPreviewData } from './forms/composer-preview';

/** Seletor de prazo + vencimento, barra de salvar e faixa: Resumo Khroma (esq.) e Margem Cliente (dir.). */
export function ComposerSummaryStrip({
  accountId,
  hasSavedAssets = false,
  preview,
  marginControl,
}: {
  readonly accountId?: string;
  readonly hasSavedAssets?: boolean;
  readonly preview: ComposerPreviewData;
  readonly marginControl: ModalMarginControl;
}) {
  return (
    <div className="mt-4 flex flex-col gap-3">
      <ContractTermSelector
        contractTermMonths={marginControl.contractTermMonths}
        dueDay={marginControl.dueDay}
        isLocked={marginControl.isLocked}
        disabled={preview.disabled}
        onChange={marginControl.onContractTermChange}
        onDueDayChange={marginControl.onDueDayChange}
      />
      {accountId && (
        <CommercialTermsSaveBar
          accountId={accountId}
          hasSavedAssets={hasSavedAssets}
          marginControl={marginControl}
        />
      )}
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
