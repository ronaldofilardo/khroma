import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listHardwareProducts, listIntegratorConsumers } from '@/modules/equipment/server/equipment-custody-read';
import { listIntegratorEquipment } from '@/modules/equipment/server/equipment-integrator-custody-read';
import { listIntegratorRequests, getIntegratorRoutingInfo } from '@/modules/equipment/server/equipment-request-read';
import type { IntegratorTabKey } from './components/IntegratorEquipamentosTabs';
import { IntegratorEquipamentosView } from './components/IntegratorEquipamentosView';

export const metadata = {
  title: 'Meus Equipamentos — KHROMA CRM',
};

export const dynamic = 'force-dynamic';

const VALID_TABS = new Set<IntegratorTabKey>(['transito', 'estoque', 'instalados', 'solicitacoes']);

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

  const [resolvedParams, equipmentList, requests, hardwareProducts, routingInfo, consumerAccounts] = await Promise.all([
    searchParams,
    listIntegratorEquipment(session),
    listIntegratorRequests(session),
    listHardwareProducts(session),
    getIntegratorRoutingInfo(session),
    listIntegratorConsumers(session),
  ]);

  const rawTab = resolvedParams.tab as IntegratorTabKey | undefined;
  const initialTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : undefined;
  const initialRequestCode = resolvedParams.requestCode?.trim() || null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
            Gestão de Equipamentos do Integrador
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Acompanhe remessas recebidas do distribuidor, estoque consignado em mãos e solicitação de novos equipamentos.
          </p>
        </div>
        <span className="inline-block rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-xs font-bold text-[var(--status-info-text)]">
          Estoque Regional Consignado
        </span>
      </div>

      <IntegratorEquipamentosView
        equipmentList={equipmentList}
        requests={requests}
        hardwareProducts={hardwareProducts}
        routingInfo={routingInfo}
        consumerAccounts={consumerAccounts}
        initialTab={initialTab}
        initialRequestCode={initialRequestCode}
      />
    </div>
  );
}
