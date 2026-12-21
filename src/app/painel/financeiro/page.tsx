import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listBillingPanel } from '@/modules/billing/server/billing-panel';
import { listIntegratorComodatoCharges } from '@/modules/billing/server/comodato-charge-read';
import { getIntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { toFinanceDto } from '@/app/painel/financeiro/finance-panel-serialization';
import { toComodatoChargeDtos } from '@/app/painel/financeiro/comodato-serialization';
import { AccessBanner } from '@/app/painel/financeiro/components/access-banner';
import { AsaasHealthBanner } from '@/app/painel/financeiro/components/asaas-health-banner';
import { FinanceiroTabs } from '@/app/painel/financeiro/components/financeiro-tabs';

export const metadata = { title: 'Financeiro — KHROMA CRM' };

export default async function FinanceiroPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const canManage = session.role === 'INTEGRADOR';
  const [rawPanel, rawComodato, asaasAccount] = await Promise.all([
    listBillingPanel(session),
    listIntegratorComodatoCharges(session),
    canManage ? getIntegratorAsaasAccountSummary(session) : Promise.resolve(null),
  ]);
  const panel = toFinanceDto(rawPanel);
  const comodatoCharges = toComodatoChargeDtos(rawComodato);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Financeiro
        </Heading>
        <Text tone="secondary" className="mt-1">
          Acompanhe boletos de comodato, fechamento mensal e solicitações de ativação devidos à
          Khroma, separados das cobranças aos seus clientes finais.
        </Text>
      </div>

      <AccessBanner blocks={panel.blocks} />
      {asaasAccount?.usesAsaas && <AsaasHealthBanner account={asaasAccount} />}

      <FinanceiroTabs
        charges={panel.charges}
        accounts={panel.accounts}
        reports={panel.reports}
        comodatoCharges={comodatoCharges}
        canManage={canManage}
        asaasAccount={asaasAccount}
      />
    </div>
  );
}
