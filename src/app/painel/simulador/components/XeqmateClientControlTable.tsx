'use client';

import { useState, useTransition } from 'react';
import { XeqmateSignalBadge } from '@/design-system/feedback/xeqmate-signal-badge';
import type { SimulatorTargetAccountDto } from '@/modules/equipment/server/xeqmate-simulator-accounts-read';
import { simulateAccountXeqmateSignalAction } from '@/modules/equipment/server/xeqmate-simulate-account-action';
import { Heading } from '@/design-system/typography/heading';

type Props = { readonly accounts: readonly SimulatorTargetAccountDto[] };

export function XeqmateClientControlTable({ accounts }: Props) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function triggerSignal(consumerAccountId: string, decision: 'RELEASE' | 'CUT') {
    const formData = new FormData();
    formData.set('consumerAccountId', consumerAccountId);
    formData.set('decision', decision);
    startTransition(async () => {
      const response = await simulateAccountXeqmateSignalAction(formData);
      setFeedback(response);
    });
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] p-4">
        <div>
          <Heading as="h2" variant="card" className="font-bold">
            Controle de Sinal por Cliente Final (Contingência SUPORTE)
          </Heading>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Operação titular no perfil Processador (/painel/processador). Use aqui apenas como contingência ou auditoria.
          </p>
        </div>
        {feedback && (
          <span className={`rounded px-2.5 py-1 text-xs font-semibold ${feedback.ok ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
            {feedback.message}
          </span>
        )}
      </div>

      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="p-3">Cliente Final</th>
            <th className="p-3">Integrador</th>
            <th className="p-3 text-center">Licenças Pagas</th>
            <th className="p-3">Sinal Operacional</th>
            <th className="p-3 text-right">Ação Simulada</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {accounts.length === 0 ? (
            <tr><td colSpan={5} className="p-6 text-center text-[var(--color-text-secondary)]">Nenhum cliente final cadastrado.</td></tr>
          ) : (
            accounts.map((acc) => {
              const hasPaidLicenses = acc.activeLicenseCount > 0;
              const isSignalReleased = acc.signal.status === 'ATIVO';
              return (
                <tr key={acc.id} className="hover:bg-[var(--color-surface-subtle)]">
                  <td className="p-3 font-medium text-[var(--color-text-primary)]">{acc.name}</td>
                  <td className="p-3 text-[var(--color-text-secondary)]">{acc.integratorName}</td>
                  <td className="p-3 text-center font-mono text-[var(--color-text-primary)]">{acc.activeLicenseCount}</td>
                  <td className="p-3">
                    <XeqmateSignalBadge status={acc.signal.status} lastPulseAt={acc.signal.lastPulseAt} readyToRelease={acc.signal.readyToRelease} showPartnerName />
                  </td>
                  <td className="p-3 text-right">
                    {!hasPaidLicenses ? (
                      <span className="text-xs text-[var(--color-text-muted)]">Sem licenças pagas</span>
                    ) : isSignalReleased ? (
                      <button type="button" disabled={isPending} onClick={() => triggerSignal(acc.id, 'CUT')} className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--status-danger-text)] hover:opacity-90 disabled:opacity-50">
                        Simular Corte
                      </button>
                    ) : (
                      <button type="button" disabled={isPending} onClick={() => triggerSignal(acc.id, 'RELEASE')} className="rounded border border-[var(--status-active-border)] bg-[var(--status-active-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--status-active-text)] hover:opacity-90 disabled:opacity-50">
                        Liberar Sinal
                      </button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
