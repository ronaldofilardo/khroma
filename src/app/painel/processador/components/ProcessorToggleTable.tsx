'use client';

import { useState, useTransition } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import type { ProcessorSignalAccountDto } from '@/modules/equipment/server/processor-signal-read';
import { toggleProcessorSignalAction } from '@/modules/equipment/server/processor-signal-toggle-action';
import { ProcessorToggleRow } from './ProcessorToggleRow';

type Props = { readonly accounts: readonly ProcessorSignalAccountDto[] };

export function ProcessorToggleTable({ accounts }: Props) {
  const [search, setSearch] = useState('');
  const [isPending, startTransition] = useTransition();
  const [pendingAccountId, setPendingAccountId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ readonly ok: boolean; readonly message: string } | null>(null);

  const normalizedQuery = search.trim().toLowerCase();
  const readyCount = accounts.filter((acc) => acc.signal.readyToRelease).length;
  const visibleAccounts = normalizedQuery.length === 0
    ? accounts
    : accounts.filter((acc) =>
        acc.name.toLowerCase().includes(normalizedQuery)
        || acc.integratorName.toLowerCase().includes(normalizedQuery),
      );

  function toggleSignal(consumerAccountId: string, decision: 'RELEASE' | 'CUT') {
    const formData = new FormData();
    formData.set('consumerAccountId', consumerAccountId);
    formData.set('decision', decision);
    setPendingAccountId(consumerAccountId);
    startTransition(async () => {
      const response = await toggleProcessorSignalAction(formData);
      setFeedback(response);
      setPendingAccountId(null);
    });
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Heading as="h2" variant="card" className="font-bold">
              Liberação Manual de Sinal por Cliente ({visibleAccounts.length})
            </Heading>
            {readyCount > 0 && (
              <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--status-pending-text)]">
                {readyCount} aguardando liberação (OK recebido)
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Clientes com pagamento confirmado pelo Suporte aparecem no topo prontos para liberar o sinal no toggle.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="processor-search" size="xs" className="sr-only">Filtrar cliente ou integrador</Label>
          <input
            id="processor-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar cliente ou integrador…"
            className="w-60 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 text-xs text-[var(--color-text-primary)]"
          />
          {feedback && (
            <span className={`rounded px-2.5 py-1 text-xs font-semibold ${feedback.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
              {feedback.message}
            </span>
          )}
        </div>
      </div>

      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="p-3">Cliente</th>
            <th className="p-3">Integrador</th>
            <th className="p-3 text-center">Licenças Ativas</th>
            <th className="p-3">Adimplência</th>
            <th className="p-3">Sinal Atual</th>
            <th className="p-3 text-right">Liberar Sinal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {visibleAccounts.length === 0 ? (
            <tr><td colSpan={6} className="p-6 text-center text-[var(--color-text-secondary)]">Nenhum cliente encontrado.</td></tr>
          ) : (
            visibleAccounts.map((acc) => (
              <ProcessorToggleRow
                key={acc.id}
                account={acc}
                isPending={isPending}
                isRowBusy={isPending && pendingAccountId === acc.id}
                onToggle={toggleSignal}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
