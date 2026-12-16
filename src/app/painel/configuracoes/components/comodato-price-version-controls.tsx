'use client';

import { Label } from '@/design-system/typography/label';

export function ComodatoPriceVersionControls({
  query,
  effectiveFrom,
  onQueryChange,
  onEffectiveFromChange,
}: {
  readonly query: string;
  readonly effectiveFrom: string;
  readonly onQueryChange: (value: string) => void;
  readonly onEffectiveFromChange: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div>
        <Label htmlFor="comodato-search">Filtrar produto / serviço</Label>
        <input
          id="comodato-search"
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Código ou nome…"
          className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]"
        />
      </div>
      <div>
        <Label htmlFor="comodato-effective-from">Vigência a partir de</Label>
        <input
          id="comodato-effective-from"
          name="effectiveFrom"
          type="datetime-local"
          value={effectiveFrom}
          onChange={(event) => onEffectiveFromChange(event.target.value)}
          className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]"
        />
      </div>
      <div>
        <Label htmlFor="comodato-notes">Observação da versão (opcional)</Label>
        <input
          id="comodato-notes"
          name="notes"
          type="text"
          maxLength={500}
          placeholder="Ex: Reajuste tabela Dez/2026"
          className="mt-1 w-full rounded border border-[var(--border-default)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]"
        />
      </div>
    </div>
  );
}
