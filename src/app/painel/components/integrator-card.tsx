'use client';

import Link from 'next/link';
import { Button } from '@/design-system/primitives/button';
import {
  resolveIntegratorOperationalStatus,
  type IntegratorOperationalStatus,
} from '@/modules/hierarchy/domain/integrator-status-rules';
import { IntegratorStatusButton } from './integrator-status-button';
import { IntegratorConsumersAccordion } from './integrator-consumers-accordion';
import { IntegratorCustodyDialog } from './integrator-custody-dialog';
import type { IntegratorItem } from './integrator-fields';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

export { IntegratorStatusButton };

const STATUS_META: Readonly<Record<IntegratorOperationalStatus, { label: string; cls: string }>> = {
  ACTIVE: {
    label: 'Ativo',
    cls: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]',
  },
  SUSPENDED: {
    label: 'Suspenso',
    cls: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]',
  },
  DEPARTED: {
    label: 'Afastado',
    cls: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  },
  CUSTODY_ACTIVE: {
    label: 'Custódia (Ativo)',
    cls: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)]',
  },
  CUSTODY_DEPARTED: {
    label: 'Custódia (Afastado)',
    cls: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]',
  },
};

export function IntegratorCard({
  integrator,
  onEdit,
  consumers,
  consumerTotalCount,
  isSupport = false,
}: {
  readonly integrator: IntegratorItem;
  readonly onEdit: (integrator: IntegratorItem) => void;
  readonly consumers?: readonly PortfolioConsumerDto[];
  readonly consumerTotalCount?: number;
  readonly isSupport?: boolean;
}) {
  const summary = resolveIntegratorOperationalStatus(integrator);
  const badge = STATUS_META[summary.status];
  const isActive = summary.status === 'ACTIVE' || summary.status === 'CUSTODY_ACTIVE';

  return (
    <div className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
        <div className="flex flex-wrap items-center gap-2">
          <span>{integrator.name}</span>
          <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          {summary.isBlocked && (
            <span className="rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-xs font-semibold text-[var(--status-danger-text)]">
              Bloqueado (Inadimplência)
            </span>
          )}
          <span className="rounded bg-[var(--surface-inset)] px-1.5 py-0.5 text-xs font-normal text-[var(--color-text-secondary)]">
            {summary.hasSettlementDay ? `Acerto: Dia ${integrator.settlementDay}` : 'Sem dia de acerto'}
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
        Titular: {summary.titularName} ({summary.titularEmail})
      </div>

      <IntegratorConsumersAccordion consumers={consumers} totalCount={consumerTotalCount} />

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border-subtle)] pt-2.5">
        {isSupport && integrator.inCustody !== true && (
          <IntegratorCustodyDialog integratorId={integrator.id} integratorName={integrator.name} />
        )}
        <Link href={`/painel/gestores/integrador/${integrator.id}`} className="rounded border border-[var(--border-default)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-brand-text)] hover:bg-[var(--surface-card)]">
          Ver Detalhes
        </Link>
        <Button size="sm" variant="outline" className="text-xs" onClick={() => onEdit(integrator)}>
          Editar Integrador
        </Button>
        <IntegratorStatusButton organizationId={integrator.id} isActive={isActive} />
      </div>
    </div>
  );
}
