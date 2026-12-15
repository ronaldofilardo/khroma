import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import type { StockKpiBucket } from '@/modules/equipment/domain/stock-tracking-stage-types';
import { listHardwareProducts, listIntegratorConsumers } from '@/modules/equipment/server/equipment-custody-read';
import { listIntegratorInTransitEquipment } from '@/modules/equipment/server/equipment-integrator-custody-read';
import { listIntegratorRequests, getIntegratorRoutingInfo } from '@/modules/equipment/server/equipment-request-read';
import { listIntegratorStockTracking } from '@/modules/equipment/server/stock-tracking-read';
import { IntegratorUnifiedStockView } from './components/IntegratorUnifiedStockView';

export const metadata = {
  title: 'Meus Equipamentos — KHROMA CRM',
};

export const dynamic = 'force-dynamic';

const LEGACY_TAB_BUCKET: Record<string, StockKpiBucket> = {
  transito: 'IN_TRANSIT',
  estoque: 'WITH_PARTNER',
  instalados: 'ACTIVE_AT_CLIENT',
};

export default async function IntegratorEquipamentosPage({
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

  if (session.role !== 'INTEGRADOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const resolvedParams = await searchParams;
  const initialRequestCode = resolvedParams.requestCode?.trim() || null;
  const rawTab = resolvedParams.tab?.trim() || '';
  const initialBucket: StockKpiBucket = LEGACY_TAB_BUCKET[rawTab] ?? 'ALL';
  const initialRequestsOpen = rawTab === 'solicitacoes';

  const [initialPage, inTransitItems, requests, hardwareProducts, routingInfo, consumerAccounts] = await Promise.all([
    listIntegratorStockTracking(session, {
      page: 1,
      pageSize: 50,
      bucket: initialBucket,
      search: initialRequestCode ?? '',
    }),
    listIntegratorInTransitEquipment(session),
    listIntegratorRequests(session),
    listHardwareProducts(session),
    getIntegratorRoutingInfo(session),
    listIntegratorConsumers(session),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Gestão de Equipamentos do Integrador
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Visão unificada por série: pedidos em aberto, cargas em trânsito, estoque em mãos, instalação, parcelas do comodato e licença.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Estoque Regional Consignado
        </span>
      </div>

      <IntegratorUnifiedStockView
        initialPage={initialPage}
        inTransitItems={inTransitItems}
        requests={requests}
        hardwareProducts={hardwareProducts}
        routingInfo={routingInfo}
        consumerAccounts={consumerAccounts}
        initialBucket={initialBucket}
        initialRequestCode={initialRequestCode}
        initialRequestsOpen={initialRequestsOpen}
      />
    </div>
  );
}
