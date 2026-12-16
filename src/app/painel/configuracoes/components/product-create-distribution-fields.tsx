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
  const totalFixed =
    parseDecimalStringToNumber(values.xeqmate) +
    parseDecimalStringToNumber(values.sierra) +
    parseDecimalStringToNumber(values.mkt) +
    parseDecimalStringToNumber(values.omni);

  const actors = [
    { key: 'xeqmate', name: 'xeqmateRepassAmount', label: 'XEQMATE', subtitle: 'Software / Tecnologia' },
    { key: 'sierra', name: 'sierraRepassAmount', label: 'SIERRA', subtitle: 'Fabricante / SPE' },
    { key: 'mkt', name: 'mktRepassAmount', label: 'MKT', subtitle: 'Módulo / Hardware' },
    { key: 'omni', name: 'omniRepassAmount', label: 'OMNI', subtitle: 'Serviço / Conexão' },
  ] as const;

  return (
    <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3.5 flex flex-col gap-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-1.5">
        <span className="font-bold text-[var(--color-text-primary)] uppercase tracking-wider text-[11px]">
          2. Repasses Absolutos por Fornecedor / Empresa (R$)
        </span>
        <span className="text-[10px] text-[var(--color-text-secondary)] font-medium">
          Gestor (% da carteira) e Khroma (saldo) são calculados sobre o comodato vigente
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
            Total de Repasses Absolutos
          </span>
          <span className="text-[10px] text-[var(--color-text-secondary)]">
            Valores fixos por licença na versão vigente do comodato
          </span>
        </div>
        <span className="text-sm font-extrabold text-[var(--color-text-primary)] font-mono">
          {formatMoney(totalFixed)}
        </span>
      </div>
    </div>
  );
}
