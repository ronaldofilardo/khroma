import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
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
    session = await authenticateRequest();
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
          Linhas contestadas pelos seus integradores. Confirme a linha na cobrança ou cancele-a.
        </Text>
      </div>

      {disputes.length === 0 ? (
        <Text tone="muted">Nenhuma contestação aberta.</Text>
      ) : (
        disputes.map((dispute) => (
          <article
            key={dispute.id}
            className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-sm"
          >
            <div className="font-semibold">
              {dispute.integratorName} · fechamento {dispute.period}
            </div>
            <div className="mt-1">
              {dispute.lineDescription} — {formatMoney(dispute.lineAmount)}
            </div>
            <p className="mt-2 whitespace-pre-wrap">Motivo: {dispute.reason}</p>
            <ResolveDisputeForm disputeId={dispute.id} />
          </article>
        ))
      )}
    </div>
  );
}
