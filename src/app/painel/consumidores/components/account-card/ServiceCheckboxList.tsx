'use client';

import type { FC } from 'react';
import type { ServiceCheckboxListProps } from '@/app/painel/consumidores/types/account-card-props';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

export const ServiceCheckboxList: FC<ServiceCheckboxListProps> = ({
  services,
  selectedIds,
  onChange,
  showPrice = true,
  disabled = false,
}) => {
  if (services.length === 0) {
    return (
      <span className="text-[11px] text-[var(--text-muted)] italic">
        Nenhum serviço avulso ativo no catálogo no momento.
      </span>
    );
  }

  return (
    <div className="mt-2.5 flex flex-col gap-2">
      {services.map((srv) => (
        <label
          key={srv.id}
          className="flex items-center justify-between gap-2 p-1.5 rounded hover:bg-[var(--surface-card)] cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              name="serviceIds"
              value={srv.id}
              checked={selectedIds.includes(srv.id)}
              disabled={disabled}
              onChange={(changeEvent) => {
                if (changeEvent.target.checked) {
                  onChange([...selectedIds, srv.id]);
                } else {
                  onChange(selectedIds.filter((serviceId) => serviceId !== srv.id));
                }
              }}
              className="rounded border-[var(--border-default)] accent-[var(--color-primary)]"
            />
            <span className="font-medium text-[var(--text-primary)]">
              {srv.code} — {srv.name}
            </span>
            {srv.isAssociated && (
              <span className="rounded bg-indigo-500/15 text-indigo-400 text-[10px] px-1 font-bold">
                Pacote Homologado
              </span>
            )}
          </div>
          {showPrice && (
            <span className="font-mono text-emerald-400 font-bold">
              {srv.currentPrice !== null ? `+ ${formatMoney(srv.currentPrice)}/mês` : 'sem preço'}
            </span>
          )}
        </label>
      ))}
    </div>
  );
};