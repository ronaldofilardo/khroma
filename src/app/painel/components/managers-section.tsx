'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import type { ManagerItem } from './manager-types';
import type { IntegratorItem } from './integrator-fields';
import { ManagerCard } from './manager-card';
import { UnassignedIntegratorsSection } from './unassigned-integrators-section';
import { ManagersModals } from './managers-modals';

export function ManagersSection({
  managers,
  unassignedIntegrators = [],
}: {
  readonly managers: readonly ManagerItem[];
  readonly unassignedIntegrators?: readonly IntegratorItem[];
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingManager, setEditingManager] = useState<ManagerItem | null>(null);
  const [editingIntegrator, setEditingIntegrator] = useState<IntegratorItem | null>(null);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Heading as="h2" variant="h3" className="mb-1">
            Carteira de Gestores
          </Heading>
          <Text tone="secondary">
            Empresas parceiras responsáveis pela gestão regional e distribuição.
          </Text>
        </div>
        <Button size="sm" onClick={() => setIsCreateOpen(true)}>
          + Novo Gestor
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {managers.length === 0 ? (
          <Text tone="muted">Nenhum gestor cadastrado ainda.</Text>
        ) : (
          managers.map((managerOrg) => (
            <ManagerCard
              key={managerOrg.id}
              managerOrg={managerOrg}
              onEdit={(mgr) => setEditingManager(mgr)}
              onEditIntegrator={(integ) => setEditingIntegrator(integ)}
            />
          ))
        )}
      </div>

      <UnassignedIntegratorsSection
        unassignedIntegrators={unassignedIntegrators}
        onEdit={(integ) => setEditingIntegrator(integ)}
      />

      <ManagersModals
        isCreateOpen={isCreateOpen}
        editingManager={editingManager}
        editingIntegrator={editingIntegrator}
        managers={managers}
        onCloseCreate={() => setIsCreateOpen(false)}
        onCloseEditManager={() => setEditingManager(null)}
        onCloseEditIntegrator={() => setEditingIntegrator(null)}
      />
    </div>
  );
}
