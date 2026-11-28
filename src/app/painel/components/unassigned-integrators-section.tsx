'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { IntegratorItem } from './integrator-fields';
import { ManagerIntegratorRow } from './manager-integrator-row';

export function UnassignedIntegratorsSection({
  unassignedIntegrators,
  onEdit,
}: {
  readonly unassignedIntegrators: readonly IntegratorItem[];
  readonly onEdit: (integrator: IntegratorItem) => void;
}) {
  if (unassignedIntegrators.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 rounded-[var(--radius-lg)] border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5">
      <div className="mb-3 flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Heading as="h3" variant="h3" className="text-amber-400">
            Integradores Sem Gestor / Aguardando Atribuição ({unassignedIntegrators.length})
          </Heading>
          <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-400 border border-emerald-500/30">
            100% Operacionais
          </span>
        </div>
        <Text tone="secondary" className="text-xs text-[var(--color-text-secondary)]">
          Estes parceiros não possuem um Gestor Master vinculado no momento. Eles continuam
          operando normalmente (cadastrando clientes, gerindo equipamentos e gerando faturamento).
          Você pode atribuí-los a uma carteira regional a qualquer momento.
        </Text>
      </div>

      <div className="flex flex-col gap-2">
        {unassignedIntegrators.map((integrator) => (
          <ManagerIntegratorRow
            key={integrator.id}
            integrator={integrator}
            onEdit={onEdit}
          />
        ))}
      </div>
    </div>
  );
}
