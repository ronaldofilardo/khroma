'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { AccountsSummaryCards } from './accounts-summary-cards';
import { AccountList } from './account-list/account-list';

const ConsumerCreateModal = dynamic(() => import('./consumer-create-modal').then((mod) => mod.ConsumerCreateModal), { ssr: false });

export function AccountsSection({
  accounts,
  canManage,
  canReadBilling = canManage,
}: {
  readonly accounts: readonly AccountDto[];
  readonly canManage: boolean;
  readonly canReadBilling?: boolean;
}) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Heading as="h2" variant="h3">
            Minhas Contas (Clientes)
          </Heading>
          <Text tone="secondary" className="mt-1">
            Sua carteira de clientes. Abra um cliente para ver ativos, licenças e vencimento.
          </Text>
        </div>
        {canManage && (
          <Button onClick={() => setIsCreateModalOpen(true)} size="sm">
            + Novo Cliente
          </Button>
        )}
      </div>

      {canReadBilling && accounts.length > 0 && <AccountsSummaryCards accounts={accounts} />}

      {accounts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-default)] p-8 text-center">
          <Text tone="muted">Nenhuma conta de cliente cadastrada ainda.</Text>
          {canManage && (
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              size="sm"
              variant="outline"
              className="mt-3"
            >
              Cadastrar Primeiro Cliente
            </Button>
          )}
        </div>
      ) : (
        <AccountList accounts={accounts} canReadBilling={canReadBilling} />
      )}

      {canManage && isCreateModalOpen && (
        <ConsumerCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}
    </div>
  );
}
