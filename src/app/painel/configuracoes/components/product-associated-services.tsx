'use client';

import { useState } from 'react';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

function toggleServiceSelection(selected: readonly string[], serviceId: string, checked: boolean): string[] {
  return checked ? [...selected, serviceId] : selected.filter((id) => id !== serviceId);
}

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
  const [baseServiceIds, setBaseServiceIds] = useState<string[]>([...(product?.baseServiceIds ?? [])]);
  const [associatedServiceIds, setAssociatedServiceIds] = useState<string[]>([...(product?.associatedServiceIds ?? [])]);
  const selectableServices = availableServices.filter((service) => service.code !== CRM_APP_SERVICE_CODE);

  if (!hardware || selectableServices.length === 0) return null;

  return (
    <div className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5 flex flex-col gap-3">
      <div className="flex flex-col gap-1 border-b border-[var(--status-info-border)] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[var(--status-info-text)] text-[11px] uppercase tracking-wider">
            1. Serviços básicos obrigatórios
          </span>
          <span className="text-[10px] bg-[var(--status-active-surface)] text-[var(--status-active-text)] font-semibold px-1.5 py-0.5 rounded">
            Incluídos automaticamente
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
          {selectableServices.map((srv) => (
            <label key={srv.id} className="flex items-center gap-2 p-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-card)] cursor-pointer">
              <input
                type="checkbox"
                name="baseServiceIds"
                value={srv.id}
                checked={baseServiceIds.includes(srv.id)}
                onChange={(event) => {
                  setBaseServiceIds((current) => toggleServiceSelection(current, srv.id, event.target.checked));
                  if (event.target.checked) setAssociatedServiceIds((current) => current.filter((id) => id !== srv.id));
                }}
                className="rounded border-[var(--border-default)] text-[var(--status-info-text)] focus:ring-[var(--status-info-text)]"
              />
              <span className="font-semibold text-[var(--color-text-primary)] text-xs">{srv.code} — {srv.name}</span>
            </label>
          ))}
        </div>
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
          {selectableServices.map((srv) => {
            const isBase = baseServiceIds.includes(srv.id);
            const checked = associatedServiceIds.includes(srv.id);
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
                  checked={!isBase && checked}
                  onChange={(event) =>
                    setAssociatedServiceIds((current) => toggleServiceSelection(current, srv.id, event.target.checked))
                  }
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
