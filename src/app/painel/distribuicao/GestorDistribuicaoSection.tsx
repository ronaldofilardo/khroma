import type { Session } from '@/server/session';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import {
  listDistributorOperationalStock,
  listGestorIntegrators,
  listHardwareProducts,
} from '@/modules/equipment/server/equipment-custody-read';
import {
  listDistributorReceivedRequests,
  listDistributorSentRequests,
} from '@/modules/equipment/server/equipment-request-read';
import { listDistributorStockTracking } from '@/modules/equipment/server/stock-tracking-read';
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
  const initialOrdersOpen = rawTab === 'solicitacoes';

  const [initialPage, operationalStock, integrators, receivedRequests, sentRequests, hardwareProducts] =
    await Promise.all([
      listDistributorStockTracking(session, {
        page: 1,
        pageSize: 50,
        bucket: initialBucket,
        search: initialRequestCode ?? '',
      }),
      listDistributorOperationalStock(session),
      listGestorIntegrators(session),
      listDistributorReceivedRequests(session),
      listDistributorSentRequests(session),
      listHardwareProducts(session),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Estoque de Distribuição & Custódia de Hardware
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Visão unificada por série: cargas do suporte, estoque local, pedidos de integradores, campo, comodato e licença.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Distribuidor Autorizado
        </span>
      </div>

      <DistributorUnifiedStockView
        initialPage={initialPage}
        operationalStock={operationalStock}
        integrators={integrators}
        receivedRequests={receivedRequests}
        sentRequests={sentRequests}
        hardwareProducts={hardwareProducts}
        canEscalate={true}
        canFulfill={true}
        canReturn={true}
        initialBucket={initialBucket}
        initialRequestCode={initialRequestCode}
        initialOrdersOpen={initialOrdersOpen}
      />
    </div>
  );
}
