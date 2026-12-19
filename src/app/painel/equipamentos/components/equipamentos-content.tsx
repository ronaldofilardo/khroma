import type { Session } from '@/server/session';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { loadIntegratorEquipmentPageData } from '@/modules/equipment/server/integrator-equipment-page-read';
import { IntegratorUnifiedStockView } from './IntegratorUnifiedStockView';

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

  return (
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
  );
}
