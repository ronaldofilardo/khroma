'use client';

import { useMemo, useState } from 'react';
import { Text } from '@/design-system/typography/text';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { AccountListRow } from './account-list-row';
import { AccountListToolbar } from './account-list-toolbar';
import { filterAccounts } from './account-list-filter';

export function AccountList({
  accounts,
  canReadBilling = true,
}: {
  readonly accounts: readonly AccountDto[];
  readonly canReadBilling?: boolean;
}) {
  const [term, setTerm] = useState('');
  const [pendingOnly, setPendingOnly] = useState(false);
  const visibleAccounts = useMemo(
    () => filterAccounts(accounts, { term, pendingOnly }),
    [accounts, term, pendingOnly],
  );

  return (
    <div className="flex flex-col gap-3">
      <AccountListToolbar
        term={term}
        pendingOnly={pendingOnly}
        visibleCount={visibleAccounts.length}
        totalCount={accounts.length}
        onTermChange={setTerm}
        onPendingOnlyChange={setPendingOnly}
      />

      {visibleAccounts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border-default)] p-6 text-center">
          <Text tone="muted" variant="body-small">
            Nenhum cliente corresponde à busca ou ao filtro.
          </Text>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {visibleAccounts.map((account) => (
            <AccountListRow key={account.id} account={account} canReadBilling={canReadBilling} />
          ))}
        </div>
      )}
    </div>
  );
}
