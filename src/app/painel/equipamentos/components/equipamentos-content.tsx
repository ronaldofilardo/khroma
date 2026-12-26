import type { Session } from '@/server/session';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { loadIntegratorEquipmentPageData } from '@/modules/equipment/server/integrator-equipment-page-read';
import { IntegratorUnifiedStockView } from './IntegratorUnifiedStockView';
import { IntegratorWorkspaceShell } from './IntegratorWorkspaceShell';
import { ComodatoWithdrawalsSection } from './comodato-withdrawals-section';

type EquipamentosContentProps = {
  readonly session: Session;
  readonly initialBucket: StockKpiBucket;
  readonly initialRequestCode: string | null;
  readonly initialRequestsOpen: boolean;
};

export async function EquipamentosContent({
  session,
  initialBucket,
  initialRequestCode,
  initialRequestsOpen,
}: EquipamentosContentProps) {
  const payload = await loadIntegratorEquipmentPageData(session, {
    page: 1,
    pageSize: 50,
    bucket: initialBucket,
    search: initialRequestCode ?? '',
  });

  const openStockByDefault =
    initialBucket !== 'ALL' || Boolean(initialRequestCode) || initialRequestsOpen;

  return (
    <IntegratorWorkspaceShell
      initialConsolidated={payload.consolidated}
      initialOpenStock={openStockByDefault}
    >
      <div className="flex flex-col gap-6">
        <IntegratorUnifiedStockView
          initialPage={payload.initialPage}
          inTransitItems={payload.inTransitItems}
          requests={payload.requests}
          hardwareProducts={payload.hardwareProducts}
          routingInfo={payload.routingInfo}
          consumerAccounts={payload.consumerAccounts}
          initialBucket={initialBucket}
          initialRequestCode={initialRequestCode}
          initialRequestsOpen={initialRequestsOpen}
        />
        <ComodatoWithdrawalsSection
          payload={payload.withdrawalsPayload}
          canStart={session.scope === 'INTEGRADOR' || session.scope === 'SUPORTE'}
          canReinstall={session.scope === 'INTEGRADOR' || session.scope === 'SUPORTE'}
          canApplyPenalty={session.scope === 'SUPORTE'}
        />
      </div>
    </IntegratorWorkspaceShell>
  );
}
