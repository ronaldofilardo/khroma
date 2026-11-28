'use client';

import { Button } from '@/design-system/primitives/button';
import { IntegratorStatusButton } from './integrator-status-button';
import { IntegratorConsumersAccordion } from './integrator-consumers-accordion';
import type { IntegratorItem } from './integrator-fields';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

export { IntegratorStatusButton };

export function IntegratorCard({
  integrator,
  onEdit,
  consumers,
}: {
  readonly integrator: IntegratorItem;
  readonly onEdit: (integrator: IntegratorItem) => void;
  readonly consumers?: readonly PortfolioConsumerDto[];
}) {
  const titularUser = integrator.users[0];
  const isActive = titularUser?.status !== 'SUSPENDED';

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex items-center justify-between font-semibold">
        <div className="flex items-center gap-2">
          <span>{integrator.name}</span>
          <span
            className={
              isActive
                ? 'rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-800'
                : 'rounded bg-gray-200 px-1.5 py-0.5 text-xs font-semibold text-gray-700'
            }
          >
            {isActive ? 'Ativo' : 'Inativo'}
          </span>
        </div>
        <span
          className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
            integrator.paymentFlow === 'DIRETO'
              ? 'bg-green-100 text-green-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {integrator.paymentFlow === 'DIRETO' ? 'Asaas (R$ 2,00)' : 'Cobrança Própria'}
        </span>
      </div>

      <div className="mt-1 text-xs text-gray-600">
        Titular: {titularUser?.fullName ?? 'Sem titular'} ({titularUser?.email ?? '-'})
      </div>

      <IntegratorConsumersAccordion consumers={consumers} />

      <div className="mt-3 flex items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-2.5">
        <Button size="sm" variant="outline" className="text-xs" onClick={() => onEdit(integrator)}>
          Editar Integrador
        </Button>
        <IntegratorStatusButton organizationId={integrator.id} isActive={isActive} />
      </div>
    </div>
  );
}
