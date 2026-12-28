'use client';

import {
  CONTRACT_TERM_OPTIONS,
  type ContractTermMonths,
} from '@/modules/catalog/domain/contract-term-rules';
import { Label } from '@/design-system/typography/label';

const DUE_DAY_VALUES = Array.from({ length: 31 }, (_, index) => index + 1);

type Props = {
  readonly contractTermMonths: ContractTermMonths;
  readonly dueDay: number;
  readonly isLocked: boolean;
  readonly disabled?: boolean;
  readonly onChange: (months: ContractTermMonths) => void;
  readonly onDueDayChange?: (day: number) => void;
};

/** Seletor de prazo de comodato (24/36/48x) e dia de vencimento (1..31), editáveis até o travamento. */
export function ContractTermSelector({
  contractTermMonths,
  dueDay,
  isLocked,
  disabled = false,
  onChange,
  onDueDayChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs">
      <div>
        <span className="font-semibold text-[var(--text-primary)]">
          Plano de Comodato &amp; Vencimento
        </span>
        <p className="text-xs text-[var(--text-muted)]">
          {isLocked
            ? `Condições travadas após solicitação de equipamento ou boleto de ativação (${contractTermMonths}x, venc. dia ${dueDay}).`
            : 'Editável até solicitar equipamentos ao Gestor/Suporte ou solicitar o boleto de ativação da 1ª licença.'}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5" role="group" aria-label="Prazo do contrato em meses">
          {CONTRACT_TERM_OPTIONS.map((months) => {
            const active = contractTermMonths === months;
            return (
              <button
                key={months}
                type="button"
                disabled={isLocked || disabled}
                aria-pressed={active}
                onClick={() => onChange(months)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  active
                    ? 'border-[var(--accent-brand)] bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
                    : 'border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {months}x
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5">
          <Label htmlFor="commercial-due-day" size="xs" className="text-[var(--text-secondary)]">
            Vencimento:
          </Label>
          <select
            id="commercial-due-day"
            aria-label="Dia de vencimento"
            disabled={isLocked || disabled || !onDueDayChange}
            value={dueDay}
            onChange={(event) => onDueDayChange?.(Number(event.target.value))}
            className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {DUE_DAY_VALUES.map((day) => (
              <option key={day} value={day}>
                Dia {day}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
