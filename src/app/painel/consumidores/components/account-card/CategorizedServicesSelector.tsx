'use client';

import { useState } from 'react';
import { groupServicesByCategory } from '@/modules/catalog/domain/service-category-rules';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ServiceCategoryAccordion } from './ServiceCategoryAccordion';
import type { CategorizedServiceOption } from './ServiceOptionRow';

type SelectorProps = {
  readonly services: readonly CategorizedServiceOption[];
  readonly selectedIds: readonly string[];
  readonly disabled?: boolean;
  readonly layout?: 'grid' | 'list';
  readonly showPrice?: boolean;
  readonly inputName?: string;
  readonly onChange: (selectedIds: string[]) => void;
};

export function CategorizedServicesSelector({
  services, selectedIds, disabled = false, layout = 'list', showPrice = true, inputName, onChange,
}: SelectorProps) {
  const groups = groupServicesByCategory(services);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(groups.filter((grp) => grp.services.some((srv) => selectedIds.includes(srv.id))).map((grp) => grp.id)),
  );

  const allExpanded = groups.length > 0 && groups.every((group) => expandedIds.has(group.id));
  const selectedTotal = services
    .filter((srv) => selectedIds.includes(srv.id))
    .reduce((sum, srv) => sum + (srv.currentPrice ?? 0), 0);

  const toggleAll = () => {
    setExpandedIds(allExpanded ? new Set() : new Set(groups.map((group) => group.id)));
  };

  const toggleExpand = (categoryId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  };

  const toggleService = (serviceId: string, checked: boolean) => {
    onChange(checked ? [...selectedIds, serviceId] : selectedIds.filter((id) => id !== serviceId));
  };

  const toggleCategoryAll = (selectableIds: readonly string[], selectAll: boolean) => {
    if (selectAll) {
      onChange([...new Set([...selectedIds, ...selectableIds])]);
      return;
    }
    const excluded = new Set(selectableIds);
    onChange(selectedIds.filter((id) => !excluded.has(id)));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={toggleAll}
          className="rounded border border-[var(--border-default)] px-2 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--surface-inset)]"
        >
          {allExpanded ? '▴ Recolher todas' : '▾ Expandir todas'}
        </button>
        <span className="tabular-nums text-[var(--text-secondary)]">
          {selectedIds.length}/{services.length} selecionado(s)
          {showPrice ? ` · ${formatMoney(selectedTotal)}/mês` : ''}
        </span>
      </div>

      <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
        {groups.map((group) => (
          <ServiceCategoryAccordion
            key={group.id}
            categoryId={group.id}
            label={group.label}
            services={group.services}
            selectedIds={selectedIds}
            isExpanded={expandedIds.has(group.id)}
            disabled={disabled}
            layout={layout}
            showPrice={showPrice}
            inputName={inputName}
            onToggleExpand={() => toggleExpand(group.id)}
            onToggleService={toggleService}
            onToggleCategoryAll={toggleCategoryAll}
          />
        ))}
      </div>
    </div>
  );
}
