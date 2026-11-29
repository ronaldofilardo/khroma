import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listBillingPanel } from '@/modules/billing/server/billing-panel';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { toFinanceDto } from '@/app/painel/financeiro/finance-panel-serialization';
import { AccessBanner } from '@/app/painel/financeiro/components/access-banner';
import { ChargesSection } from '@/app/painel/financeiro/components/charges-section';
import { ReportSection } from '@/app/painel/financeiro/components/report-section';

export const metadata = { title: 'Financeiro — KHROMA CRM' };

/**
 * Painel financeiro do Integrador (Sprints E e F): cobrança dos consumidores
 * com a regra dos 3 ciclos (D-33), taxa R$ 2,00 em canal Asaas, fechamento
 * mensal para o SUPORTE (D-16) e liberação/bloqueio de acesso (D-21).
 */
export default async function FinanceiroPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const panel = toFinanceDto(await listBillingPanel(session));
  const canManage = session.role === 'INTEGRADOR';

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Financeiro
        </Heading>
        <Text tone="secondary" className="mt-1">
          Cobranças dos seus consumidores finais (3 ciclos com pró-rata), taxa operacional de R$
          2,00 em canal Asaas e fechamento mensal das licenças ligadas para pagamento ao SUPORTE.
        </Text>
      </div>

      <AccessBanner blocks={panel.blocks} />

      <ChargesSection
        charges={panel.charges}
        accounts={panel.accounts}
        canManage={canManage}
      />

      <ReportSection reports={panel.reports} canManage={canManage} />
    </div>
  );
}
