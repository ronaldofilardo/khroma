'use client';

export function ProductEditRepassesFields({
  gestorValue,
  onGestorChange,
  supplierValue,
  onSupplierChange,
  suporteValue,
  onSuporteChange,
}: {
  readonly gestorValue: number;
  readonly onGestorChange: (val: number) => void;
  readonly supplierValue: number;
  readonly onSupplierChange: (val: number) => void;
  readonly suporteValue: number;
  readonly onSuporteChange: (val: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5 text-xs">
      <span className="border-b border-[var(--border-subtle)] pb-2 text-xs font-semibold text-[var(--color-text-primary)]">
        3. Divisão de Repasses da Licença (R$ Fixos)
      </span>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)]">
          <div>
            <span className="font-bold text-[var(--color-text-primary)] block">Gestor de Carteira</span>
            <span className="text-[10px] text-[var(--color-text-secondary)]">Comissão fixa do distribuidor regional</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-bold text-[var(--color-text-secondary)] text-xs">R$</span>
            <input
              name="gestorRepassAmount"
              inputMode="decimal"
              value={gestorValue > 0 ? gestorValue : ''}
              onChange={(event) => onGestorChange(Number(event.target.value.replace(',', '.')) || 0)}
              placeholder="0,00"
              className="w-20 rounded border px-2 py-1 text-right font-bold text-[var(--color-text-primary)] text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)]">
          <div>
            <span className="font-bold text-[var(--color-text-primary)] block">Fornecedor Concessionária</span>
            <span className="text-[10px] text-[var(--color-text-secondary)]">Repasse operacional da licença à concessionária</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-bold text-[var(--color-text-secondary)] text-xs">R$</span>
            <input
              name="supplierRepassAmount"
              inputMode="decimal"
              value={supplierValue > 0 ? supplierValue : ''}
              onChange={(event) => onSupplierChange(Number(event.target.value.replace(',', '.')) || 0)}
              placeholder="0,00"
              className="w-20 rounded border px-2 py-1 text-right font-bold text-[var(--color-text-primary)] text-xs"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)]">
          <div>
            <span className="font-bold text-[var(--color-text-primary)] block">Operadora Suporte (KHROMA)</span>
            <span className="text-[10px] text-[var(--color-text-secondary)]">Custo operacional de infraestrutura do sistema</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-bold text-[var(--color-text-secondary)] text-xs">R$</span>
            <input
              name="suporteRepassAmount"
              inputMode="decimal"
              value={suporteValue > 0 ? suporteValue : ''}
              onChange={(event) => onSuporteChange(Number(event.target.value.replace(',', '.')) || 0)}
              placeholder="0,00"
              className="w-20 rounded border px-2 py-1 text-right font-bold text-[var(--color-text-primary)] text-xs"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
