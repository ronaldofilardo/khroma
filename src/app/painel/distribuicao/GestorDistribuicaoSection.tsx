import type { Session } from '@/server/session';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { queryHardwareProductsTx } from '@/modules/equipment/server/equipment-custody-read';
import {
  queryDistributorReceivedTabTx,
  queryGestorIntegratorsTx,
} from '@/modules/equipment/server/distributor-distribution-tab-repository';
import { executeStockTrackingTx } from '@/modules/equipment/server/stock-tracking-read';
import { DistributorUnifiedStockView } from './components/DistributorUnifiedStockView';

const LEGACY_TAB_BUCKET: Record<string, StockKpiBucket> = {
  transito: 'IN_TRANSIT_MANAGER',
  estoque: 'WITH_MANAGER',
  campo: 'WITH_INTEGRATORS',
};

export async function GestorDistribuicaoSection({
  session,
  tab,
  requestCode,
}: {
  readonly session: Session;
  readonly tab?: string;
  readonly requestCode?: string;
}) {
  const initialRequestCode = requestCode?.trim() || null;
  const rawTab = tab?.trim() || '';
  const initialBucket: StockKpiBucket = LEGACY_TAB_BUCKET[rawTab] ?? 'ALL';
  const initialOrdersOpen = rawTab === 'solicitacoes' && !initialRequestCode;

  const payload = await executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const [initialPage, integrators, hardwareProducts] = await Promise.all([
      executeStockTrackingTx(
        tx,
        { page: 1, pageSize: 50, bucket: initialBucket, search: initialRequestCode ?? '' },
        { scopeFilter: { distributorOrgId: session.organizationId }, includeSupplier: false, includeLocation: false },
      ),
      queryGestorIntegratorsTx(tx, session.organizationId),
      queryHardwareProductsTx(tx),
    ]);
    const receivedTab = initialOrdersOpen
      ? await queryDistributorReceivedTabTx(tx, session, { page: 1, pageSize: 50 })
      : null;
    return { initialPage, integrators, hardwareProducts, receivedTab };
  });

  return (
    <DistributorUnifiedStockView
      initialPage={payload.initialPage}
      initialOperationalStock={payload.receivedTab?.operationalStock ?? null}
      initialReceivedRequests={payload.receivedTab?.receivedRequests ?? null}
      integrators={payload.integrators}
      hardwareProducts={payload.hardwareProducts}
      canEscalate={true}
      canFulfill={true}
      canReturn={true}
      initialBucket={initialBucket}
      initialRequestCode={initialRequestCode}
      initialOrdersOpen={initialOrdersOpen}
    />
  );
}
