'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Button } from '@/design-system/primitives/button';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { AccountCard } from '@/app/painel/consumidores/components/account-card';
import { ConsumerCreateModal } from './consumer-create-modal';
import { AccountsSummaryCards } from './accounts-summary-cards';

export function AccountsSection({
  accounts,
  products,
  canManage,
}: {
  readonly accounts: readonly AccountDto[];
  readonly products: readonly ProductOptionDto[];
  readonly canManage: boolean;
}) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Heading as="h2" variant="h3">
            Minhas Contas (Consumidores Finais)
          </Heading>
          <Text tone="secondary" className="mt-1">
            Visão isolada da sua carteira. Cada conta tem seus ativos e o dia de vencimento de livre
            escolha.
          </Text>
        </div>
        {canManage && (
          <Button onClick={() => setIsCreateModalOpen(true)} size="sm">
            + Novo Consumidor Final
          </Button>
        )}
      </div>

      {accounts.length > 0 && <AccountsSummaryCards accounts={accounts} />}

      <div className="flex flex-col gap-4">
        {accounts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border-default)] p-8 text-center">
            <Text tone="muted">Nenhuma conta de consumidor final cadastrada ainda.</Text>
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
          accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              products={products}
              canManage={canManage}
            />
          ))
        )}
      </div>

      {canManage && isCreateModalOpen && (
        <ConsumerCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          products={products}
        />
      )}
    </div>
  );
}
