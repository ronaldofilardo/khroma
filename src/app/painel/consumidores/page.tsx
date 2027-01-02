import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listIntegratorPanel } from '@/modules/contracts/server/integrator-panel-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { toPanelDto } from '@/app/painel/consumidores/panel-serialization';
import { AccountsSection } from '@/app/painel/consumidores/components/accounts-section';

export const metadata = { title: 'Clientes' };

/**
 * Painel exclusivo do Integrador (Sprints C e D): lista compacta das contas de
 * consumidor final. O detalhe (ativos, licenças e vencimento) fica na rota
 * `/painel/consumidores/[accountId]`. RLS isola as contas por integrador.
 */
export default async function ConsumidoresPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const canReadBilling = hasRolePermission(session.role, 'billing:read');
  const rawPanel = await listIntegratorPanel(session, { crmPriceOnly: true });
  const panel = toPanelDto(rawPanel, new Date(), [], undefined, { canReadBilling });
  const canManage = session.role === 'INTEGRADOR';

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">
            Clientes
          </Heading>
          <Text tone="secondary" className="mt-1">
            Cadastre seus clientes e abra cada conta para vincular ativos e ligar/desligar licenças.
            O que está ligado entra no faturamento; desligado não é cobrado.
          </Text>
        </div>
        {canManage && (
          <Link
            href="/painel/equipamentos"
            className="self-start sm:self-auto rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors whitespace-nowrap"
          >
            Solicitar Equipamentos
          </Link>
        )}
      </div>

      <AccountsSection accounts={panel.accounts} canManage={canManage} canReadBilling={canReadBilling} />
    </div>
  );
}
