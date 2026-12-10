'use client';

import { useEffect, useId, useRef } from 'react';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ServiceOptionRow, type CategorizedServiceOption } from './ServiceOptionRow';

type AccordionProps = {
  readonly categoryId: string;
  readonly label: string;
  readonly services: readonly CategorizedServiceOption[];
  readonly selectedIds: readonly string[];
  readonly isExpanded: boolean;
  readonly disabled: boolean;
  readonly layout: 'grid' | 'list';
  readonly showPrice: boolean;
  readonly inputName?: string;
  readonly onToggleExpand: () => void;
  readonly onToggleService: (serviceId: string, checked: boolean) => void;
  readonly onToggleCategoryAll: (selectableIds: readonly string[], selectAll: boolean) => void;
};

export function ServiceCategoryAccordion({
  categoryId, label, services, selectedIds, isExpanded, disabled,
  layout, showPrice, inputName, onToggleExpand, onToggleService, onToggleCategoryAll,
}: AccordionProps) {
  const panelId = `${useId()}-${categoryId}`;
  const selectAllRef = useRef<HTMLInputElement>(null);
  const selectableIds = services.filter((srv) => srv.currentPrice !== null).map((srv) => srv.id);
  const selectedInCategory = services.filter((srv) => selectedIds.includes(srv.id));
  const selectedSelectableCount = selectableIds.filter((id) => selectedIds.includes(id)).length;
  const allSelected = selectableIds.length > 0 && selectedSelectableCount === selectableIds.length;
  const someSelected = selectedSelectableCount > 0 && !allSelected;
  const subtotal = selectedInCategory.reduce((sum, srv) => sum + (srv.currentPrice ?? 0), 0);

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = someSelected;
  }, [someSelected]);

  return (
    <div className="rounded-md border border-[var(--border-default)] bg-[var(--surface-card)]">
      <div className="flex items-center gap-2 px-2.5 py-2">
        <input
          ref={selectAllRef}
          type="checkbox"
          checked={allSelected}
          disabled={disabled || selectableIds.length === 0}
          aria-label={`Selecionar todos de ${label}`}
          className="shrink-0 accent-[var(--color-primary)]"
          onChange={(event) => onToggleCategoryAll(selectableIds, event.target.checked)}
        />
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={onToggleExpand}
          className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--text-primary)]"
        >
          <span className="truncate">{isExpanded ? '▾' : '▸'} {label}</span>
          <span className="flex shrink-0 items-center gap-2 text-[11px] font-normal tabular-nums text-[var(--text-secondary)]">
            <span>
              {selectableIds.length === 0 ? `0 de ${services.length} disponíveis` : `[${selectedInCategory.length}/${services.length}]`}
            </span>
            {showPrice && subtotal > 0 && (
              <span className="font-semibold text-[var(--color-primary)]">{formatMoney(subtotal)}/mês</span>
            )}
          </span>
        </button>
      </div>
      <ul
        id={panelId}
        hidden={!isExpanded}
        className={`border-t border-[var(--border-subtle)] p-2 ${
          layout === 'grid' ? 'grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3' : 'flex flex-col gap-1.5'
        }`}
      >
        {services.map((srv) => (
          <ServiceOptionRow
            key={srv.id}
            service={srv}
            isSelected={selectedIds.includes(srv.id)}
            isUnavailable={disabled || srv.currentPrice === null}
            showPrice={showPrice}
            inputName={inputName}
            onToggle={(checked) => onToggleService(srv.id, checked)}
          />
        ))}
      </ul>
    </div>
  );
}
