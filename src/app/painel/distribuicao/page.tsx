import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { getOrganizationHeaderInfo } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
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

export const metadata = {
  title: 'Estoque de Distribuição de Hardware — KHROMA CRM',
};

export const dynamic = 'force-dynamic';

const LEGACY_TAB_BUCKET: Record<string, StockKpiBucket> = {
  transito: 'IN_TRANSIT_MANAGER',
  estoque: 'WITH_MANAGER',
  campo: 'WITH_INTEGRATORS',
};

export default async function DistribuicaoPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly tab?: string; readonly requestCode?: string }>;
}) {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const org = await getOrganizationHeaderInfo(session);
  if (session.role === 'GESTOR' && !org?.isDistributor) {
    redirect('/painel');
  }

  const resolvedParams = await searchParams;
  const initialRequestCode = resolvedParams.requestCode?.trim() || null;
  const rawTab = resolvedParams.tab?.trim() || '';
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

  const isGestor = session.role === 'GESTOR';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4">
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
        canEscalate={isGestor}
        canFulfill={isGestor}
        canReturn={isGestor}
        initialBucket={initialBucket}
        initialRequestCode={initialRequestCode}
        initialOrdersOpen={initialOrdersOpen}
      />
    </div>
  );
}
