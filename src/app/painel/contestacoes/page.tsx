import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listOpenDisputesForManager } from '@/modules/billing/server/closing-dispute-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ResolveDisputeForm } from '@/app/painel/components/resolve-dispute-form';

export const metadata = { title: 'Contestações de fechamento — KHROMA CRM' };

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default async function ContestacoesPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') redirect('/painel');

  const disputes = await listOpenDisputesForManager(session);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">Contestações de fechamento</Heading>
        <Text tone="secondary" className="mt-1">
          Linhas contestadas pelos integradores. Confirme a linha na cobrança ou cancele-a.
        </Text>
      </div>

      {disputes.length === 0 ? (
        <Text tone="muted">Nenhuma contestação aberta.</Text>
      ) : (
        disputes.map((dispute) => {
          const isIntervention = session.role === 'SUPORTE' && dispute.managerId !== null;
          return (
            <article
              key={dispute.id}
              className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold">
                  {dispute.integratorName} · fechamento {dispute.period}
                </div>
                <span
                  className={
                    isIntervention
                      ? 'rounded bg-[var(--status-warning-surface)] px-2 py-0.5 text-xs font-medium text-[var(--status-warning-text)]'
                      : 'rounded bg-[var(--surface-inset)] px-2 py-0.5 text-xs font-medium text-[var(--color-text-secondary)]'
                  }
                >
                  {dispute.managerId === null
                    ? 'Sob Custódia (SUPORTE)'
                    : `Gestor: ${dispute.managerName ?? 'Gestor'} · aberta há ${dispute.daysOpen} dia(s)`}
                </span>
              </div>
              <div className="mt-1">
                {dispute.lineDescription} — {formatMoney(dispute.lineAmount)}
              </div>
              <p className="mt-2 whitespace-pre-wrap">Motivo: {dispute.reason}</p>
              <ResolveDisputeForm disputeId={dispute.id} requireNote={isIntervention} />
            </article>
          );
        })
      )}
    </div>
  );
}
