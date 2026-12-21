import type { Session } from '@/server/session';
import { listBillingPanel } from '@/modules/billing/server/billing-panel';
import { listIntegratorComodatoCharges } from '@/modules/billing/server/comodato-charge-read';
import { getIntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';
import { toFinanceDto } from '@/app/painel/financeiro/finance-panel-serialization';
import { toComodatoChargeDtos } from '@/app/painel/financeiro/comodato-serialization';
import { AccessBanner } from '@/app/painel/financeiro/components/access-banner';
import { AsaasHealthBanner } from '@/app/painel/financeiro/components/asaas-health-banner';
import { FinanceiroTabs } from '@/app/painel/financeiro/components/financeiro-tabs';

export async function FinanceiroContent({
  session,
  canManage,
}: {
  readonly session: Session;
  readonly canManage: boolean;
}) {
  const [rawPanel, rawComodato, asaasAccount] = await Promise.all([
    listBillingPanel(session),
    listIntegratorComodatoCharges(session),
    canManage ? getIntegratorAsaasAccountSummary(session) : Promise.resolve(null),
  ]);
  const panel = toFinanceDto(rawPanel);
  const comodatoCharges = toComodatoChargeDtos(rawComodato);

  return (
    <div className="flex flex-col gap-8">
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
