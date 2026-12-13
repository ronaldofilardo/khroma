'use client';

import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import {
  computeModalMarginSummary,
  type ModalMarginControl,
} from '../hooks/useModalMarginControl';
import { LockedMarginBanner } from './LockedMarginBanner';
import { MarginControlsSection } from './MarginControlsSection';

type MarginSummaryBlockProps = {
  readonly marginControl: ModalMarginControl;
  readonly equipmentAmount: number;
  readonly servicesAmount: number;
  readonly crmAmount: number;
  readonly showIncludeProducts?: boolean;
  readonly disabled?: boolean;
};

/** Controle da margem % e vencimento na 1ª inserção; travado nas demais inserções. */
export function MarginSummaryBlock({
  marginControl,
  equipmentAmount,
  servicesAmount,
  crmAmount,
  showIncludeProducts = true,
  disabled = false,
}: MarginSummaryBlockProps) {
  const { breakdown, finalMonthly, secondInstallment } = computeModalMarginSummary(
    marginControl, equipmentAmount, servicesAmount, crmAmount, showIncludeProducts,
  );

  return (
    <div className="rounded-xl border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3.5 text-xs">
      {marginControl.isLocked ? (
        <LockedMarginBanner marginControl={marginControl} />
      ) : (
        <MarginControlsSection marginControl={marginControl} disabled={disabled} />
      )}

      <div className="mt-3 space-y-1 border-t border-[var(--border-default)] pt-2.5">
        <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
          <span>Base com margem (sem CRM):</span>
          <span className="tabular-nums">{formatMoney(breakdown.baseMonthly)}</span>
        </div>
        <div className="flex justify-between text-[11px] text-[var(--status-active-text)]">
          <span>+ Margem Integrador ({marginControl.marginPercent.toFixed(2)}%):</span>
          <span className="font-semibold tabular-nums">+ {formatMoney(breakdown.marginAmount)}</span>
        </div>
        <div className="flex justify-between text-xs font-bold text-[var(--status-active-text)]">
          <span>Valor Final Cliente (mensal):</span>
          <span className="tabular-nums">{formatMoney(finalMonthly)}/mês</span>
        </div>
        {secondInstallment && (
          <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
            <span>2ª parcela pro-rata est. ({secondInstallment.daysDiff}d, venc. dia {marginControl.dueDay}):</span>
            <span className="tabular-nums">{formatMoney(secondInstallment.secondInstallmentAmount)}</span>
          </div>
        )}
        <p className="pt-1 text-[10px] text-[var(--text-muted)]">
          Licença básica CRM ({formatMoney(crmAmount)}) permanece sempre no preço base.
        </p>
      </div>
    </div>
  );
}
