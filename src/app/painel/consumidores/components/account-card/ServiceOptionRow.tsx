'use client';

import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

export type CategorizedServiceOption = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly currentPrice: number | null;
  readonly isAssociated?: boolean;
};

type ServiceOptionRowProps = {
  readonly service: CategorizedServiceOption;
  readonly isSelected: boolean;
  readonly isUnavailable: boolean;
  readonly showPrice: boolean;
  readonly inputName?: string;
  readonly onToggle: (checked: boolean) => void;
};

export function ServiceOptionRow({
  service, isSelected, isUnavailable, showPrice, inputName, onToggle,
}: ServiceOptionRowProps) {
  return (
    <li>
      <label
        title={`${service.code} — ${service.name}`}
        className={`flex min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-colors ${
          isUnavailable ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
        } ${
          isSelected
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
            : 'border-[var(--border-default)] hover:bg-[var(--surface-inset)]'
        }`}
      >
        <input
          type="checkbox"
          name={inputName}
          value={service.id}
          checked={isSelected}
          disabled={isUnavailable}
          className="shrink-0 accent-[var(--color-primary)]"
          onChange={(event) => onToggle(event.target.checked)}
        />
        <span className="min-w-0 flex-1 truncate text-[var(--text-primary)]">{service.name}</span>
        {service.isAssociated && (
          <span className="shrink-0 rounded bg-[var(--status-info-surface)] px-1 text-[10px] font-bold text-[var(--status-info-text)]">
            Homologado
          </span>
        )}
        {showPrice && (
          <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
            {service.currentPrice === null ? 'sem preço' : `${formatMoney(service.currentPrice)}/mês`}
          </span>
        )}
      </label>
    </li>
  );
}
