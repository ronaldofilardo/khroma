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

/** Controle da margem % e resumo claro: Custo Khroma + Margem = Valor Final Cliente. */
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
  const totalKhromaCost = Number((equipmentAmount + servicesAmount + crmAmount).toFixed(2));
  const nonMarginTotal = Number((fixedEquipment + crmAmount).toFixed(2));

  return (
    <div className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-5">
      <div>
        {marginControl.isLocked ? (
          <LockedMarginBanner marginControl={marginControl} />
        ) : (
          <MarginControlsSection marginControl={marginControl} disabled={disabled} />
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[var(--status-active-border)]/40 pt-3.5">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 text-sm text-[var(--text-primary)]">
            <span className="font-medium">Custo Khroma (total)</span>
            <span className="font-bold tabular-nums">{formatMoney(totalKhromaCost)}</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Base c/ margem ({marginControl.includeProducts ? 'Equip. + Serviços' : 'apenas Serviços'}):{' '}
            <strong className="tabular-nums text-[var(--text-primary)]">{formatMoney(breakdown.baseMonthly)}</strong>
            {nonMarginTotal > 0 && (
              <>
                {' · '}Sem margem ({fixedEquipment > 0 ? 'Equip. + CRM' : 'CRM'}):{' '}
                <strong className="tabular-nums text-[var(--text-primary)]">{formatMoney(nonMarginTotal)}</strong>
              </>
            )}
          </p>
        </div>

        <div className="flex items-baseline justify-between gap-2 text-sm font-bold text-[var(--status-active-text)]">
          <span>+ Margem do Integrador ({marginControl.marginPercent.toFixed(2)}%)</span>
          <span className="text-base tabular-nums">+ {formatMoney(breakdown.marginAmount)}</span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--status-active-border)]/50 pt-2.5 text-[var(--status-active-text)]">
          <span className="text-sm font-bold uppercase tracking-wide">
            Valor Final Cliente ({marginControl.contractTermMonths}x)
          </span>
          <span className="text-3xl font-extrabold leading-tight tabular-nums">
            {formatMoney(finalMonthly)}
            <span className="text-sm font-semibold">/mês</span>
          </span>
        </div>

        {secondInstallment && (
          <div className="flex items-baseline justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>2ª parcela pro-rata est. ({secondInstallment.daysDiff}d, venc. dia {marginControl.dueDay})</span>
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              {formatMoney(secondInstallment.secondInstallmentAmount)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
