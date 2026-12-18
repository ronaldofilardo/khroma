import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listOpenDisputesForManager, type OpenDisputeRow } from '@/modules/billing/server/closing-dispute-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { DisputeIntegratorGroup } from '@/app/painel/contestacoes/components/dispute-integrator-group';

export const metadata = { title: 'Contestações de fechamento — KHROMA CRM' };

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function groupByIntegrator(disputes: readonly OpenDisputeRow[]): [string, OpenDisputeRow[]][] {
  const groups = new Map<string, OpenDisputeRow[]>();
  for (const dispute of disputes) {
    const bucket = groups.get(dispute.integratorId) ?? [];
    bucket.push(dispute);
    groups.set(dispute.integratorId, bucket);
  }
  return [...groups.entries()];
}

export default async function ContestacoesPage({
  searchParams,
}: {
  readonly searchParams?: Promise<{ readonly aba?: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') redirect('/painel');

  const params = searchParams ? await searchParams : undefined;
  const activeTab = params?.aba === 'resolvidas' ? 'RESOLVIDAS' : 'ABERTA';
  const disputes = await listOpenDisputesForManager(session, activeTab);
  const grouped = groupByIntegrator(disputes);
  const totalHeld = disputes.reduce((sum, entry) => sum + entry.lineAmount, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Heading as="h1" variant="h2">Contestações de fechamento</Heading>
          <Text tone="secondary" className="mt-1">
            {activeTab === 'ABERTA'
              ? `${disputes.length} contestação(ões) aberta(s) · Total congelado/retido: ${formatMoney(totalHeld)}`
              : `${disputes.length} contestação(ões) resolvida(s) no histórico`}
          </Text>
        </div>
        <div className="flex gap-2 text-xs font-medium">
          <Link
            href="/painel/contestacoes?aba=abertas"
            className={`rounded border px-3 py-1.5 ${activeTab === 'ABERTA' ? 'border-[var(--color-primary)] bg-[var(--surface-card)]' : 'border-[var(--border-default)] text-[var(--text-secondary)]'}`}
          >
            Abertas
          </Link>
          <Link
            href="/painel/contestacoes?aba=resolvidas"
            className={`rounded border px-3 py-1.5 ${activeTab === 'RESOLVIDAS' ? 'border-[var(--color-primary)] bg-[var(--surface-card)]' : 'border-[var(--border-default)] text-[var(--text-secondary)]'}`}
          >
            Resolvidas
          </Link>
        </div>
      </div>

      {disputes.length === 0 ? (
        <Text tone="muted">
          {activeTab === 'ABERTA' ? 'Nenhuma contestação aberta.' : 'Nenhuma contestação resolvida registrada.'}
        </Text>
      ) : activeTab === 'ABERTA' ? (
        grouped.map(([integratorId, rows]) => (
          <DisputeIntegratorGroup
            key={integratorId}
            integratorName={rows[0]?.integratorName ?? 'Integrador'}
            disputes={rows}
            isSuporte={session.role === 'SUPORTE'}
          />
        ))
      ) : (
        <div className="flex flex-col gap-2">
          {disputes.map((entry) => (
            <article key={entry.id} className="rounded border border-[var(--border-default)] bg-[var(--surface-card)] p-3 text-xs">
              <div className="flex flex-wrap justify-between gap-2 font-semibold">
                <span>{entry.integratorName} · fechamento {entry.period} · {entry.lineDescription}</span>
                <span>{entry.status === 'CONFIRMADA' ? 'Linha confirmada' : 'Linha cancelada'} · {formatMoney(entry.lineAmount)}</span>
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Motivo: {entry.reason}
                {entry.resolutionNote && <> · Resolução: {entry.resolutionNote}</>}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
