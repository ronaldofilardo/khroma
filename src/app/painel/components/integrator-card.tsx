'use client';

import { Button } from '@/design-system/primitives/button';
import { IntegratorStatusButton } from './integrator-status-button';
import { IntegratorConsumersAccordion } from './integrator-consumers-accordion';
import { IntegratorCustodyDialog } from './integrator-custody-dialog';
import type { IntegratorItem } from './integrator-fields';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

export { IntegratorStatusButton };

export function IntegratorCard({
  integrator,
  onEdit,
  consumers,
  isSupport = false,
}: {
  readonly integrator: IntegratorItem;
  readonly onEdit: (integrator: IntegratorItem) => void;
  readonly consumers?: readonly PortfolioConsumerDto[];
  readonly isSupport?: boolean;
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
                ? 'rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--status-active-text)]'
                : 'rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-text-primary)]'
            }
          >
            {isActive ? 'Ativo' : 'Inativo'}
          </span>
        </div>
        <span
          className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
            integrator.paymentFlow === 'DIRETO'
              ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
              : 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]'
          }`}
        >
          {integrator.paymentFlow === 'DIRETO' ? 'Asaas (R$ 2,00)' : 'Cobrança Própria'}
        </span>
      </div>

      <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
        Titular: {titularUser?.fullName ?? 'Sem titular'} ({titularUser?.email ?? '-'})
      </div>

      <IntegratorConsumersAccordion consumers={consumers} />

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-2.5">
        {isSupport && integrator.inCustody !== true && (
          <IntegratorCustodyDialog integratorId={integrator.id} integratorName={integrator.name} />
        )}
        <Button size="sm" variant="outline" className="text-xs" onClick={() => onEdit(integrator)}>
          Editar Integrador
        </Button>
        <IntegratorStatusButton organizationId={integrator.id} isActive={isActive} />
      </div>
    </div>
  );
}
