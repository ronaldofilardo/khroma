import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { getOrganizationHeaderInfo } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import {
  listDistributorEquipment,
  listGestorIntegrators,
  listHardwareProducts,
} from '@/modules/equipment/server/equipment-custody-read';
import {
  listDistributorReceivedRequests,
  listDistributorSentRequests,
} from '@/modules/equipment/server/equipment-request-read';
import { getGestorRegionalEquipmentTrace } from '@/modules/equipment/server/equipment-gestor-trace-read';
import { DistributorView } from './components/DistributorView';
import { RegionalFleetFunnelCard } from './components/RegionalFleetFunnelCard';

export const metadata = {
  title: 'Estoque de Distribuição de Hardware — KHROMA CRM',
};

export const dynamic = 'force-dynamic';

export default async function DistribuicaoPage() {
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

  const [equipmentList, integrators, receivedRequests, sentRequests, hardwareProducts, regionalTrace] =
    await Promise.all([
      listDistributorEquipment(session),
      listGestorIntegrators(session),
      listDistributorReceivedRequests(session),
      listDistributorSentRequests(session),
      listHardwareProducts(session),
      getGestorRegionalEquipmentTrace(session),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Estoque de Distribuição & Custódia de Hardware
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Cadeia de custódia física, remessa em 2 fases, despacho regional e devolução reversa.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Distribuidor Autorizado
        </span>
      </div>

      <RegionalFleetFunnelCard trace={regionalTrace} />

      <DistributorView
        equipmentList={equipmentList}
        integrators={integrators}
        receivedRequests={receivedRequests}
        sentRequests={sentRequests}
        hardwareProducts={hardwareProducts}
        canEscalate={session.role === 'GESTOR'}
        canFulfill={session.role === 'GESTOR'}
      />
    </div>
  );
}
