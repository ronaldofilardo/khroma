'use client';

export type ProductMode = 'none' | 'existing' | 'new';

const BUTTON_CLASS = 'py-1.5 px-2 rounded text-xs font-semibold transition-colors';
const ACTIVE_CLASS =
  'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-2xs font-bold';
const INACTIVE_CLASS = 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]';

function buttonClass(active: boolean): string {
  return `${BUTTON_CLASS} ${active ? ACTIVE_CLASS : INACTIVE_CLASS}`;
}

export function CompanyProductModeSelector({
  value,
  onChange,
  onChooseNone,
}: {
  readonly value: ProductMode;
  readonly onChange: (mode: ProductMode) => void;
  readonly onChooseNone: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 pt-2 border-t border-[var(--border-subtle)]">
      <span className="block text-xs font-semibold text-[var(--text-secondary)]">
        Vínculo com Produto / Serviço (Opcional)
      </span>
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)]">
        <button type="button" onClick={onChooseNone} className={buttonClass(value === 'none')}>
          Apenas Fornecedor
        </button>
        <button
          type="button"
          onClick={() => onChange('existing')}
          className={buttonClass(value === 'existing')}
        >
          Vincular Existente
        </button>
        <button
          type="button"
          onClick={() => onChange('new')}
          className={buttonClass(value === 'new')}
        >
          + Criar Novo Produto
        </button>
      </div>
    </div>
  );
}
