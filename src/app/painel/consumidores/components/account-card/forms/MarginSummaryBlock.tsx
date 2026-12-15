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
  readonly disabled?: boolean;
};

/** Controle da margem % e vencimento na 1ª inserção; travado nas demais inserções. */
export function MarginSummaryBlock({
  marginControl,
  equipmentAmount,
  servicesAmount,
  crmAmount,
  disabled = false,
}: MarginSummaryBlockProps) {
  const { breakdown, fixedEquipment, finalMonthly, secondInstallment } = computeModalMarginSummary(
    marginControl, equipmentAmount, servicesAmount, crmAmount,
  );
  const baseLabel = marginControl.includeProducts
    ? 'Base com margem (Equip. + Serviços):'
    : 'Base com margem (apenas Serviços):';

  return (
    <div className="rounded-xl border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3.5 text-xs">
      {marginControl.isLocked ? (
        <LockedMarginBanner marginControl={marginControl} />
      ) : (
        <MarginControlsSection marginControl={marginControl} disabled={disabled} />
      )}

      <div className="mt-3 space-y-1 border-t border-[var(--border-default)] pt-2.5">
        <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
          <span>{baseLabel}</span>
          <span className="tabular-nums">{formatMoney(breakdown.baseMonthly)}</span>
        </div>
        <div className="flex justify-between text-[11px] text-[var(--status-active-text)]">
          <span>+ Margem Integrador ({marginControl.marginPercent.toFixed(2)}%):</span>
          <span className="font-semibold tabular-nums">+ {formatMoney(breakdown.marginAmount)}</span>
        </div>
        {fixedEquipment > 0 && (
          <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
            <span>+ Equipamentos (sem margem):</span>
            <span className="tabular-nums">{formatMoney(fixedEquipment)}</span>
          </div>
        )}
        {crmAmount > 0 && (
          <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
            <span>+ Licença básica CRM (sem margem):</span>
            <span className="tabular-nums">{formatMoney(crmAmount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-[var(--status-active-border)]/40 pt-1 text-xs font-bold text-[var(--status-active-text)]">
          <span>Valor Final Cliente ({marginControl.contractTermMonths}x):</span>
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
