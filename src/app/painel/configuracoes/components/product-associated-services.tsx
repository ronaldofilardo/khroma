'use client';

import { useState } from 'react';
import type { ProductDto } from '@/app/painel/configuracoes/dto';

export function ProductAssociatedServices({
  product,
  isHardware,
  availableServices = [],
}: {
  readonly product?: ProductDto;
  readonly isHardware?: boolean;
  readonly availableServices?: readonly ProductDto[];
}) {
  const hardware = product?.isHardware ?? isHardware ?? false;
  const [baseServiceId, setBaseServiceId] = useState<string>(product?.baseServiceId ?? '');

  if (!hardware || availableServices.length === 0) return null;

  return (
    <div className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5 flex flex-col gap-3">
      <div className="flex flex-col gap-1 border-b border-[var(--status-info-border)] pb-2.5">
        <label htmlFor="baseServiceId" className="flex items-center gap-2">
          <span className="font-bold text-[var(--status-info-text)] text-[11px] uppercase tracking-wider">
            1. Licença Básica Obrigatória (Khroma)
          </span>
          <span className="text-[10px] bg-[var(--status-active-surface)] text-[var(--status-active-text)] font-semibold px-1.5 py-0.5 rounded">
            Embutida no Hardware
          </span>
        </label>
        <select
          id="baseServiceId"
          name="baseServiceId"
          value={baseServiceId}
          onChange={(event) => setBaseServiceId(event.target.value)}
          className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)] font-medium focus:border-[var(--status-info-border)] focus:outline-none"
        >
          <option value="">Nenhuma (Hardware puro sem licença básica)</option>
          {availableServices.map((srv) => (
            <option key={srv.id} value={srv.id}>{srv.code} — {srv.name}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[var(--status-info-text)] text-[11px] uppercase tracking-wider">
            2. Add-ons Homologados no Cardápio (Opcionais)
          </span>
          <span className="text-[10px] bg-[var(--status-info-surface)] text-[var(--status-info-text)] font-semibold px-1.5 py-0.5 rounded">
            Personalizável pelo Integrador
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
          {availableServices.map((srv) => {
            const isBase = srv.id === baseServiceId;
            const checked = !isBase && Boolean(product?.associatedServiceIds?.includes(srv.id));
            const cardCls = isBase
              ? 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] opacity-60 cursor-not-allowed'
              : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--status-info-border)] cursor-pointer';

            return (
              <label key={srv.id} className={`flex items-center gap-2 p-2 rounded border ${cardCls}`}>
                <input
                  type="checkbox"
                  name="associatedServiceIds"
                  value={srv.id}
                  disabled={isBase}
                  defaultChecked={checked}
                  className="rounded border-[var(--border-default)] text-[var(--status-info-text)] focus:ring-[var(--status-info-text)]"
                />
                <div className="flex flex-col">
                  <span className="font-semibold text-[var(--color-text-primary)] text-xs">{srv.code} — {srv.name}</span>
                  {isBase && (
                    <span className="text-[10px] text-[var(--status-active-text)] font-medium">
                      (Licença básica obrigatória)
                    </span>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
