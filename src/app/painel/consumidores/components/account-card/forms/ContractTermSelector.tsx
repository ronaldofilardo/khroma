'use client';

import {
  CONTRACT_TERM_OPTIONS,
  type ContractTermMonths,
} from '@/modules/catalog/domain/contract-term-rules';

type Props = {
  readonly contractTermMonths: ContractTermMonths;
  readonly isLocked: boolean;
  readonly disabled?: boolean;
  readonly onChange: (months: ContractTermMonths) => void;
};

/** Seletor de prazo de comodato (24, 36 ou 48 meses) aplicado a todos os equipamentos e serviços. */
export function ContractTermSelector({
  contractTermMonths,
  isLocked,
  disabled = false,
  onChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--surface-inset)] px-3.5 py-2.5 text-xs">
      <div>
        <span className="font-semibold text-[var(--text-primary)]">
          Plano de Comodato (Equipamentos + Serviços)
        </span>
        <p className="text-[11px] text-[var(--text-muted)]">
          {isLocked
            ? `Prazo travado na 1ª inserção da conta em ${contractTermMonths}x meses.`
            : 'Escolha o prazo do contrato: todos os valores de parcela abaixo serão ajustados.'}
        </p>
      </div>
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
    </div>
  );
}
