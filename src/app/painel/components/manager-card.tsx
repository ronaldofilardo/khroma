'use client';

import { useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import type { ManagerItem } from './manager-types';
import type { IntegratorItem } from './integrator-fields';
import { ManagerRoutesBadge } from './manager-routes-badge';
import { ToggleStatusButton } from './toggle-status-button';
import { ManagerIntegratorsList } from './manager-integrators-list';

export function ManagerCard({
  managerOrg,
  onEdit,
  onEditIntegrator,
}: {
  readonly managerOrg: ManagerItem;
  readonly onEdit: (manager: ManagerItem) => void;
  readonly onEditIntegrator: (integrator: IntegratorItem) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const routes = managerOrg.routes ?? [];
  const titularUser = managerOrg.users[0];
  const isActive = titularUser?.status !== 'SUSPENDED';

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex items-center justify-between font-semibold">
        <div className="flex flex-wrap items-center gap-2">
          <span>{managerOrg.name}</span>
          <span
            className={
              isActive
                ? 'rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-800'
                : 'rounded bg-gray-200 px-1.5 py-0.5 text-xs font-semibold text-gray-700'
            }
          >
            {isActive ? 'Ativo' : 'Inativo'}
          </span>
          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
            Comissão: {managerOrg.commissionPercent ?? 0}%
          </span>
        </div>
        {managerOrg.isDistributor && (
          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-800">
            Distribuidor
          </span>
        )}
      </div>
      <div className="mt-1 text-xs text-gray-600">
        Titular: {titularUser?.fullName ?? 'Sem titular'} ({titularUser?.email ?? '-'})
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--color-border-subtle)] pt-2 text-xs">
        <span className="font-semibold text-gray-700">Área de Responsabilidade:</span>
        <ManagerRoutesBadge routes={routes} />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-2.5">
        <Button
          size="sm"
          variant="outline"
          className="text-xs text-indigo-700 border-indigo-200 hover:bg-indigo-50"
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded
            ? 'Ocultar Integradores ▲'
            : `Ver Integradores da Carteira (${managerOrg.integrators.length}) ▼`}
        </Button>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="text-xs" onClick={() => onEdit(managerOrg)}>
            Editar Gestor
          </Button>
          <ToggleStatusButton organizationId={managerOrg.id} isActive={isActive} />
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3 border-t border-gray-200 pt-3">
          <ManagerIntegratorsList
            integrators={managerOrg.integrators}
            onEdit={onEditIntegrator}
          />
        </div>
      )}
    </div>
  );
}
