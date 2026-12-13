'use client';

import Link from 'next/link';
import { Button } from '@/design-system/primitives/button';
import type { IntegratorItem } from './integrator-fields';
import { IntegratorStatusButton } from './integrator-card';

export function ManagerIntegratorRow({
  integrator,
  onEdit,
}: {
  readonly integrator: IntegratorItem;
  readonly onEdit: (integrator: IntegratorItem) => void;
}) {
  const titularUser = integrator.users[0];
  const isActive = titularUser?.status !== 'SUSPENDED';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-card)] p-3 text-xs">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[var(--color-text-primary)]">{integrator.name}</span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              isActive
                ? 'border border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
                : 'border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {isActive ? 'Ativo' : 'Inativo'}
          </span>
          <span
            className={`rounded border border-[var(--color-border-subtle)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-text-secondary)]`}
          >
            {integrator.paymentFlow === 'DIRETO' ? 'Asaas (R$ 2,00)' : 'Cobrança Própria'}
          </span>
        </div>
        <div className="text-[11px] text-[var(--color-text-muted)]">
          Titular: {titularUser?.fullName ?? 'Sem titular'} ({titularUser?.email ?? '-'})
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href={`/painel/gestores/integrador/${integrator.id}`}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--status-info-border)] px-2.5 py-1 text-xs text-[var(--status-info-text)] hover:bg-[var(--status-info-surface)] transition-colors"
        >
          🔍 Ver Equipamentos
        </Link>
        <Button
          size="sm"
          variant="outline"
          className="text-xs"
          onClick={() => onEdit(integrator)}
        >
          Editar
        </Button>
        <IntegratorStatusButton organizationId={integrator.id} isActive={isActive} />
      </div>
    </div>
  );
}
