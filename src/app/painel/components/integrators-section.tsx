'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import { IntegratorCard } from './integrator-card';
import { IntegratorModals } from './integrator-modals';
import { IntegratorStatusPills } from './integrator-status-pills';
import { filterIntegrators } from './integrator-filter';
import type { IntegratorItem, ManagerOption } from './integrator-fields';
import type { IntegratorStatusFilter } from '@/modules/hierarchy/domain/integrator-status-rules';
import type { PortfolioConsumerDto } from '@/modules/hierarchy/server/gestor-portfolio-read';

export function IntegratorsSection({
  integrators,
  managers,
  isSupport,
  canCreate = false,
  consumers = [],
  consumerCountsByIntegrator,
}: {
  readonly integrators: readonly IntegratorItem[];
  readonly managers: readonly ManagerOption[];
  readonly isSupport: boolean;
  readonly canCreate?: boolean;
  readonly consumers?: readonly PortfolioConsumerDto[];
  readonly consumerCountsByIntegrator?: Readonly<Record<string, number>>;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIntegrator, setEditingIntegrator] = useState<IntegratorItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<IntegratorStatusFilter>('ALL');

  const consumersMap = new Map<string, PortfolioConsumerDto[]>();
  consumers.forEach((cons) => {
    const list = consumersMap.get(cons.integratorId) ?? [];
    list.push(cons);
    consumersMap.set(cons.integratorId, list);
  });

  const displayedIntegrators = filterIntegrators(integrators, consumersMap, searchTerm, statusFilter);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Integradores & Carteira de Clientes
          </Heading>
          <Text tone="secondary">
            Empresas credenciadas e seus respectivos clientes finais atendidos na região.
          </Text>
        </div>
        {canCreate ? (
          <Button size="sm" onClick={() => setIsModalOpen(true)}>
            + Novo Integrador
          </Button>
        ) : null}
      </div>

      <IntegratorStatusPills
        integrators={integrators}
        activeFilter={statusFilter}
        isSupport={isSupport}
        onSelect={setStatusFilter}
      />

      <div className="mb-4">
        <input
          id="integrators-search"
          name="integratorsSearch"
          type="search"
          aria-label="Buscar por integrador, cliente final ou número de série"
          placeholder="Buscar por integrador, cliente final ou número de série..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          className="w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]"
        />
      </div>

      <div className="flex flex-col gap-3">
        {displayedIntegrators.length === 0 ? (
          <Text tone="muted">Nenhum integrador encontrado para o filtro selecionado.</Text>
        ) : (
          displayedIntegrators.map((integ) => (
            <IntegratorCard
              key={integ.id}
              integrator={integ}
              consumers={consumersMap.get(integ.id) ?? []}
              consumerTotalCount={consumerCountsByIntegrator?.[integ.id]}
              isSupport={isSupport}
              onEdit={(targetInteg) => setEditingIntegrator(targetInteg)}
            />
          ))
        )}
      </div>

      <IntegratorModals
        isCreateOpen={isModalOpen}
        editingIntegrator={editingIntegrator}
        managers={managers}
        isSupport={isSupport}
        onCloseCreate={() => setIsModalOpen(false)}
        onCloseEdit={() => setEditingIntegrator(null)}
      />
    </div>
  );
}
