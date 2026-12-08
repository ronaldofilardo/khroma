import Link from 'next/link';
import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listIntegratorPanel } from '@/modules/contracts/server/integrator-panel-read-service';
import { listIntegratorAvailableStock } from '@/modules/equipment/server/equipment-custody-read';
import { getIntegratorRoutingInfo } from '@/modules/equipment/server/equipment-request-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { toPanelDto } from '@/app/painel/consumidores/panel-serialization';
import { AccountCard } from '@/app/painel/consumidores/components/account-card';

export const metadata = { title: 'Cliente — KHROMA CRM' };

/**
 * Detalhe da conta de consumidor final: ativos vinculados, liga/desliga por
 * item e vencimento de livre escolha (D-25). RLS isola a conta por integrador.
 */
export default async function ConsumerAccountPage({
  params,
}: {
  readonly params: Promise<{ readonly accountId: string }>;
}) {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const { accountId } = await params;
  const canManage = session.role === 'INTEGRADOR';
  const [rawPanel, availableStock, routingInfo] = await Promise.all([
    listIntegratorPanel(session),
    listIntegratorAvailableStock(session),
    canManage ? getIntegratorRoutingInfo(session) : Promise.resolve(null),
  ]);
  const panel = toPanelDto(rawPanel, new Date(), availableStock);
  const account = panel.accounts.find((candidate) => candidate.id === accountId);

  if (account === undefined) {
    redirect('/painel/consumidores');
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 border-b border-[var(--color-border-subtle)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Você está aqui"
            className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]"
          >
            <Link href="/painel" className="hover:text-[var(--color-text-primary)] transition-colors">
              Painel
            </Link>
            <span>/</span>
            <Link
              href="/painel/consumidores"
              className="hover:text-[var(--color-text-primary)] transition-colors"
            >
              Clientes
            </Link>
            <span>/</span>
            <span className="font-semibold text-[var(--color-text-primary)]">{account.name}</span>
          </nav>

          <Link
            href="/painel/consumidores"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--surface-inset)] transition-colors"
          >
            ← Voltar para Clientes
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Heading as="h1" variant="h2">
            {account.name}
          </Heading>
          <span className="rounded bg-blue-500/15 border border-blue-500/30 px-1.5 py-0.5 text-xs font-medium text-blue-400">
            {account.kindLabel}
          </span>
        </div>

        <Text variant="caption" tone="secondary">
          Ativos vinculados, licenças e vencimento desta conta.
        </Text>
      </div>

      <AccountCard
        account={account}
        products={panel.products}
        canManage={canManage}
        showAccountName={false}
        requestRouting={routingInfo}
      />
    </div>
  );
}
