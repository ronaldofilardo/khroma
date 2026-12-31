import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { queryHardwareProductsTx } from '@/modules/equipment/server/equipment-custody-read';
import { queryGestorIntegratorsTx } from '@/modules/equipment/server/distribution-tab-read';
import { queryGestorPortfolioRequestsTx } from '@/modules/equipment/server/equipment-request-read';
import { executeStockTrackingTx } from '@/modules/equipment/server/stock-tracking-read';
import { GestorPortfolioHardwareView } from './components/GestorPortfolioHardwareView';
import type { PortfolioRequestRowDto } from './components/GestorPortfolioRequestsTable';

export async function GestorPortfolioHardwareSection({
  session,
  requestCode,
}: {
  readonly session: Session;
  readonly requestCode?: string;
}) {
  const initialRequestCode = requestCode?.trim() || null;

  const payload = await executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const [initialPage, integrators, hardwareProducts, rawRequests] = await Promise.all([
      executeStockTrackingTx(
        tx,
        { page: 1, pageSize: 50, bucket: 'ALL', search: initialRequestCode ?? '' },
        { scopeFilter: { managerOrgId: session.organizationId }, includeSupplier: false, includeLocation: false },
      ),
      queryGestorIntegratorsTx(tx, session.organizationId),
      queryHardwareProductsTx(tx),
      queryGestorPortfolioRequestsTx(tx, session.organizationId, 100),
    ]);
    return { initialPage, integrators, hardwareProducts, rawRequests };
  });

  const requests: PortfolioRequestRowDto[] = payload.rawRequests.map((req) => ({
    id: req.id,
    requestCode: req.requestCode,
    integratorName: req.requesterOrg.name,
    productLabel: `${req.product.code} — ${req.product.name}`,
    quantity: req.quantity,
    fulfilledCount: req._count.fulfillments,
    destination: req.destination,
    status: req.status,
    consumerName: req.consumerAccount?.name ?? null,
    createdAtIso: req.createdAt.toISOString(),
  }));

  return (
    <GestorPortfolioHardwareView
      initialPage={payload.initialPage}
      integrators={payload.integrators}
      hardwareProducts={payload.hardwareProducts}
      requests={requests}
      initialRequestCode={initialRequestCode}
    />
  );
}
