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
    <div className="rounded border border-indigo-200 bg-indigo-50/40 p-3.5 flex flex-col gap-3">
      <div className="flex flex-col gap-1 border-b border-indigo-200/80 pb-2.5">
        <label htmlFor="baseServiceId" className="flex items-center gap-2">
          <span className="font-bold text-indigo-950 text-[11px] uppercase tracking-wider">
            1. Licença Básica Obrigatória (Khroma)
          </span>
          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded">
            Embutida no Hardware
          </span>
        </label>
        <select
          id="baseServiceId"
          name="baseServiceId"
          value={baseServiceId}
          onChange={(event) => setBaseServiceId(event.target.value)}
          className="rounded border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 font-medium focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Nenhuma (Hardware puro sem licença básica)</option>
          {availableServices.map((srv) => (
            <option key={srv.id} value={srv.id}>{srv.code} — {srv.name}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="font-bold text-indigo-950 text-[11px] uppercase tracking-wider">
            2. Add-ons Homologados no Cardápio (Opcionais)
          </span>
          <span className="text-[10px] bg-blue-100 text-blue-800 font-semibold px-1.5 py-0.5 rounded">
            Personalizável pelo Integrador
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
          {availableServices.map((srv) => {
            const isBase = srv.id === baseServiceId;
            const checked = !isBase && Boolean(product?.associatedServiceIds?.includes(srv.id));
            const cardCls = isBase
              ? 'bg-gray-100 border-gray-200 opacity-60 cursor-not-allowed'
              : 'bg-white border-gray-200 hover:border-indigo-400 cursor-pointer';

            return (
              <label key={srv.id} className={`flex items-center gap-2 p-2 rounded border ${cardCls}`}>
                <input
                  type="checkbox"
                  name="associatedServiceIds"
                  value={srv.id}
                  disabled={isBase}
                  defaultChecked={checked}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="flex flex-col">
                  <span className="font-semibold text-gray-800 text-xs">{srv.code} — {srv.name}</span>
                  {isBase && (
                    <span className="text-[10px] text-emerald-700 font-medium">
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
