'use client';

import type { ProductDto } from '@/app/painel/configuracoes/dto';

export function ProductServiceCheckboxGrid({
  name,
  services,
  selectedIds,
  disabledIds = [],
  onToggle,
}: {
  readonly name: string;
  readonly services: readonly ProductDto[];
  readonly selectedIds: readonly string[];
  readonly disabledIds?: readonly string[];
  readonly onToggle: (serviceId: string, checked: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
      {services.map((service) => {
        const isDisabled = disabledIds.includes(service.id);
        const isChecked = !isDisabled && selectedIds.includes(service.id);
        const cardStyle = isDisabled
          ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--surface-subtle)] opacity-60'
          : 'cursor-pointer border-[var(--border-subtle)] bg-[var(--surface-card)] hover:border-[var(--status-info-border)]';

        return (
          <label key={service.id} className={`flex items-center gap-2 rounded border p-2 ${cardStyle}`}>
            <input
              type="checkbox"
              name={name}
              value={service.id}
              disabled={isDisabled}
              checked={isChecked}
              onChange={(event) => onToggle(service.id, event.target.checked)}
              className="rounded border-[var(--border-default)] text-[var(--status-info-text)] focus:ring-[var(--status-info-text)]"
            />
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                {service.code} — {service.name}
              </span>
              {isDisabled && (
                <span className="text-xs font-medium text-[var(--status-active-text)]">
                  (Obrigatório no kit)
                </span>
              )}
            </div>
          </label>
        );
      })}
    </div>
  );
}
