import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { getIntegratorAccountDetail } from '@/modules/contracts/server/integrator-account-detail-read-service';
import { listIntegratorAvailableStock } from '@/modules/equipment/server/equipment-custody-read';
import { getIntegratorRoutingInfo } from '@/modules/equipment/server/equipment-request-read';
import { toPanelDto } from '@/app/painel/consumidores/panel-serialization';
import { AccountCard } from '@/app/painel/consumidores/components/account-card';
import { KhromaChevron } from '@/design-system/primitives/khroma-chevron';

export const metadata = { title: 'Cliente — KHROMA CRM' };

/**
 * Detalhe da conta de consumidor final: ativos vinculados, liga/desliga por
 * item e vencimento de livre escolha (D-25). RLS isola a conta por integrador.
 */
function resolveComposerPreset(query: {
  readonly tab?: string;
  readonly productId?: string;
  readonly serial?: string;
}) {
  const validTabs = new Set(['catalog', 'services', 'non-khroma', 'kit']);
  const tab = query.tab && validTabs.has(query.tab)
    ? (query.tab as 'catalog' | 'services' | 'non-khroma' | 'kit')
    : undefined;
  const selectedProductId = query.productId?.trim() || '';
  const serialNumberInput = query.serial?.trim() || '';
  if (!tab && !selectedProductId && !serialNumberInput) return undefined;
  return { activeTab: tab ?? 'catalog', selectedProductId, serialNumberInput };
}

export default async function ConsumerAccountPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly accountId: string }>;
  readonly searchParams: Promise<{ readonly tab?: string; readonly productId?: string; readonly serial?: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const [{ accountId }, query] = await Promise.all([params, searchParams]);
  const initialComposerPreset = resolveComposerPreset(query);
  const canManage = session.role === 'INTEGRADOR';
  const [rawDetail, availableStock, routingInfo] = await Promise.all([
    getIntegratorAccountDetail(session, accountId),
    listIntegratorAvailableStock(session),
    canManage ? getIntegratorRoutingInfo(session) : Promise.resolve(null),
  ]);
  if (rawDetail === null) {
    redirect('/painel/consumidores');
  }
  const panel = toPanelDto(rawDetail, new Date(), availableStock);
  const account = panel.accounts[0];

  if (account === undefined) {
    redirect('/painel/consumidores');
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <nav
          aria-label="Você está aqui"
          className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]"
        >
          <Link href="/painel" className="hover:text-[var(--text-primary)] transition-colors">
            Painel
          </Link>
          <KhromaChevron className="text-[var(--text-muted)]" />
          <Link
            href="/painel/consumidores"
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Clientes
          </Link>
          <KhromaChevron className="text-[var(--text-muted)]" />
          <span className="font-semibold text-[var(--text-primary)]">{account.name}</span>
          <span className="ml-1 rounded border border-[var(--border-default)] bg-[var(--surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
            {account.kindLabel}
          </span>
        </nav>

        <Link
          href="/painel/consumidores"
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
          <span>Voltar para Clientes</span>
        </Link>
      </div>

      <AccountCard
        account={account}
        products={panel.products}
        canManage={canManage}
        showAccountName={false}
        requestRouting={routingInfo}
        initialComposerPreset={initialComposerPreset}
      />
    </div>
  );
}
