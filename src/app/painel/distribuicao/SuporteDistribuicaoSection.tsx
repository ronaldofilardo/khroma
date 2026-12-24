import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import {
  queryBatchCodesTx,
  queryBatchesPaginatedTx,
  queryDemandConsolidationTx,
  queryPurchaseOrdersTx,
  queryStockFormDataTx,
  querySuporteDispatchTabTx,
} from '@/modules/equipment/server/distribution-tab-read';
import { executeStockTrackingTx } from '@/modules/equipment/server/stock-tracking-read';
import { StockUnifiedView } from './stock-components/StockUnifiedView';

function resolveInitialTab(tab?: string): 'stock' | 'batches' | 'dispatch' | 'demand' {
  if (tab === 'batches' || tab === 'dispatch' || tab === 'demand' || tab === 'stock') return tab;
  return 'stock';
}

export async function SuporteDistribuicaoSection({
  session,
  tab,
}: {
  readonly session: Session;
  readonly tab?: string;
}) {
  const initialTab = resolveInitialTab(tab);

  const payload = await executeTenantTransaction(session, 'equipment:stock-read', async (tx) => {
    const [initialPage, formData, batchCodes] = await Promise.all([
      executeStockTrackingTx(
        tx,
        { page: 1, pageSize: 50, search: '', bucket: 'ALL' },
        { includeSupplier: true, includeLocation: true },
      ),
      queryStockFormDataTx(tx),
      queryBatchCodesTx(tx),
    ]);
    const batchesPage =
      initialTab === 'batches' ? await queryBatchesPaginatedTx(tx, { page: 1, pageSize: 50 }) : null;
    const dispatchTab =
      initialTab === 'dispatch' ? await querySuporteDispatchTabTx(tx, session, { page: 1, pageSize: 50 }) : null;
    const demandTab =
      initialTab === 'demand'
        ? await Promise.all([queryDemandConsolidationTx(tx), queryPurchaseOrdersTx(tx)]).then(
            ([rows, purchaseOrders]) => ({ rows, purchaseOrders, fetchedAtIso: new Date().toISOString() }),
          )
        : null;
    return { initialPage, formData, batchCodes, batchesPage, dispatchTab, demandTab };
  });

  const formattedProducts = payload.formData.products.map((prod) => ({
    id: prod.id,
    name: prod.name,
    code: prod.code,
    description: prod.description,
    companyId: prod.companyLinks[0]?.companyId ?? null,
  }));

  return (
    <StockUnifiedView
      initialPage={payload.initialPage}
      batchCodes={payload.batchCodes}
      initialBatches={payload.batchesPage?.rows ?? null}
      initialDispatch={payload.dispatchTab}
      initialDemand={payload.demandTab}
      suppliers={payload.formData.suppliers}
      products={formattedProducts}
      distributors={payload.formData.distributors}
      initialTab={initialTab}
    />
  );
}
