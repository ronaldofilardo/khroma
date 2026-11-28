'use client';

import { Label } from '@/design-system/typography/label';
import { formatMoney } from '@/lib/format';
import {
  parseDecimalStringToNumber,
  type DistributionInputs,
} from './use-product-create-state';

export function ProductCreateDistributionFields({
  values,
  onValueChange,
}: {
  readonly values: DistributionInputs;
  readonly onValueChange: (key: keyof DistributionInputs, rawValue: string) => void;
}) {
  const total =
    parseDecimalStringToNumber(values.khroma) +
    parseDecimalStringToNumber(values.xeqmate) +
    parseDecimalStringToNumber(values.sierra) +
    parseDecimalStringToNumber(values.mkt) +
    parseDecimalStringToNumber(values.omni) +
    parseDecimalStringToNumber(values.gestor);

  const actors = [
    { key: 'khroma', name: 'khromaRepassAmount', label: 'KHROMA', subtitle: 'Operadora Central' },
    { key: 'xeqmate', name: 'xeqmateRepassAmount', label: 'XEQMATE', subtitle: 'Software / Tecnologia' },
    { key: 'sierra', name: 'sierraRepassAmount', label: 'SIERRA', subtitle: 'Fabricante / SPE' },
    { key: 'mkt', name: 'mktRepassAmount', label: 'MKT', subtitle: 'Módulo / Hardware' },
    { key: 'omni', name: 'omniRepassAmount', label: 'OMNI', subtitle: 'Serviço / Conexão' },
    { key: 'gestor', name: 'gestorRepassAmount', label: 'GESTOR', subtitle: 'Master de Carteira' },
  ] as const;

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 flex flex-col gap-3 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] pb-1.5">
        <span className="font-bold text-[var(--color-text-primary)] uppercase tracking-wider text-[11px]">
          2. Distribuição por Ator (Quem recebe na venda / licença)
        </span>
        <span className="text-[10px] text-[var(--color-text-secondary)] font-medium">Valores unitários em R$</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {actors.map((actor) => (
          <div
            key={actor.key}
            className="p-2.5 rounded bg-[var(--color-surface)] border border-[var(--color-border-subtle)] flex flex-col gap-1.5 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <Label htmlFor={`dist-${actor.key}`} className="font-bold text-xs text-[var(--color-text-primary)]">
                {actor.label}
              </Label>
              <span className="text-[10px] text-[var(--color-text-secondary)] font-mono">R$</span>
            </div>
            <input
              id={`dist-${actor.key}`}
              name={actor.name}
              inputMode="decimal"
              placeholder="0,00"
              value={values[actor.key]}
              onChange={(event) => onValueChange(actor.key, event.target.value)}
              className="w-full rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] px-2 py-1 text-right font-bold text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
            />
            <span className="text-[9px] text-[var(--color-text-secondary)] truncate">{actor.subtitle}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between rounded bg-[var(--color-surface)] border border-[var(--color-border-strong)] px-3 py-2 text-[var(--color-text-primary)] shadow-xs">
        <div className="flex flex-col">
          <span className="font-bold text-xs uppercase tracking-wide text-[var(--color-text-primary)]">
            TOTAL (Preço Calculado)
          </span>
          <span className="text-[10px] text-[var(--color-text-secondary)]">Soma de todos os participantes</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-sm font-extrabold text-[var(--color-text-primary)] font-mono">
            {formatMoney(total)}
          </span>
          <input
            type="hidden"
            name="priceAmount"
            value={total > 0 ? total.toFixed(2).replace('.', ',') : ''}
          />
        </div>
      </div>
    </div>
  );
}
