'use client';

import type { PartnerOption } from './partner-option';

export interface RouteRecord {
  readonly id: string;
  readonly ddd: string;
  readonly regionName: string;
  readonly responsibleType: string;
  readonly responsibleOrgId: string;
  readonly active: boolean;
}

export interface DddRouteTableProps {
  readonly routes: readonly RouteRecord[];
  readonly partners: readonly PartnerOption[];
}

function RouteRow({
  route,
  partners,
}: {
  readonly route: RouteRecord;
  readonly partners: readonly PartnerOption[];
}) {
  const partner = partners.find((candidate) => candidate.id === route.responsibleOrgId);
  return (
    <tr className="hover:bg-[var(--color-surface-subtle)]">
      <td className="p-3 font-mono font-bold text-sm text-[var(--accent-brand-text)]">
        {route.ddd}
      </td>
      <td className="p-3 font-medium text-[var(--color-text-primary)]">
        {route.regionName}
      </td>
      <td className="p-3 text-xs text-[var(--color-text-secondary)]">{route.responsibleType}</td>
      <td className="p-3 text-sm">
        {partner?.name ?? (
          <span className="text-[var(--color-text-muted)]">ID: {route.responsibleOrgId}</span>
        )}
      </td>
      <td className="p-3">
        {route.active ? (
          <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--status-active-text)]">
            Ativo
          </span>
        ) : (
          <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text-primary)]">
            Inativo
          </span>
        )}
      </td>
    </tr>
  );
}

export function DddRouteTable({ routes, partners }: DddRouteTableProps) {
  return (
    <div className="lg:col-span-2 overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-secondary)]">
          <tr>
            <th className="p-3">DDD</th>
            <th className="p-3">Região</th>
            <th className="p-3">Tipo</th>
            <th className="p-3">Parceiro Responsável</th>
            <th className="p-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {routes.length === 0 ? (
            <tr>
              <td colSpan={5} className="p-6 text-center text-[var(--color-text-secondary)]">
                Nenhuma rota regional cadastrada.
              </td>
            </tr>
          ) : (
            routes.map((route) => (
              <RouteRow key={route.id} route={route} partners={partners} />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
