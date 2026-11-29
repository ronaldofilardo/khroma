import Link from 'next/link';
import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listIntegratorPanel } from '@/modules/contracts/server/integrator-panel-read-service';
import { listIntegratorAvailableStock } from '@/modules/equipment/server/equipment-custody-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { toPanelDto } from '@/app/painel/consumidores/panel-serialization';
import { AccountsSection } from '@/app/painel/consumidores/components/accounts-section';

export const metadata = { title: 'Consumidores Finais — KHROMA CRM' };

/**
 * Painel exclusivo do Integrador (Sprints C e D): contas de consumidor final,
 * ativos vinculados (fato gerador da licença), liga/desliga por item e
 * vencimento de livre escolha (D-25). RLS isola as contas por integrador.
 */
export default async function ConsumidoresPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const [rawPanel, availableStock] = await Promise.all([
    listIntegratorPanel(session),
    listIntegratorAvailableStock(session),
  ]);

  const panel = toPanelDto(rawPanel, new Date(), availableStock);
  const canManage = session.role === 'INTEGRADOR';

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">
            Consumidores Finais
          </Heading>
          <Text tone="secondary" className="mt-1">
            Cadastre seus clientes (condomínio, empresa, indústria ou residência), vincule os ativos
            e ligue/desligue cada licença. O que está ligado entra no faturamento que você paga ao
            SUPORTE; desligado não é cobrado nem liberado.
          </Text>
        </div>
        <Link
          href="/painel/equipamentos"
          className="self-start sm:self-auto rounded bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shadow-sm"
        >
          📦 Solicitar Equipamentos
        </Link>
      </div>

      <AccountsSection accounts={panel.accounts} products={panel.products} canManage={canManage} />
    </div>
  );
}
