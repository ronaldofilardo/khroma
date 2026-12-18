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

/** Controle da margem % e resumo 60/30/10: Custo Khroma + Margem = Valor Final Cliente. */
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
    <div className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
      <div>
        {marginControl.isLocked ? (
          <LockedMarginBanner marginControl={marginControl} />
        ) : (
          <MarginControlsSection marginControl={marginControl} disabled={disabled} />
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3.5">
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 text-sm text-[var(--text-primary)]">
            <span className="font-medium">Custo Khroma (total)</span>
            <span className="font-bold tabular-nums">{formatMoney(totalKhromaCost)}</span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[var(--text-secondary)]">
            <span>
              Base c/ margem ({marginControl.includeProducts ? 'Equip. + Serviços' : 'apenas Serviços'}):{' '}
              <strong className="tabular-nums text-[var(--text-primary)]">{formatMoney(breakdown.baseMonthly)}</strong>
            </span>
            {nonMarginTotal > 0 && (
              <span>
                Sem margem ({fixedEquipment > 0 ? 'Equip. + CRM' : 'CRM'}):{' '}
                <strong className="tabular-nums text-[var(--text-primary)]">{formatMoney(nonMarginTotal)}</strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-2 text-sm font-semibold">
          <span className="text-[var(--text-secondary)]">
            Margem do Integrador ({marginControl.marginPercent.toFixed(2)}%)
          </span>
          <span className="text-base tabular-nums text-[var(--status-active-text)]">
            + {formatMoney(breakdown.marginAmount)}
          </span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Valor final cliente ({marginControl.contractTermMonths}x)
          </span>
          <span className="text-3xl font-extrabold leading-tight tabular-nums text-[var(--accent-trust)]">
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
