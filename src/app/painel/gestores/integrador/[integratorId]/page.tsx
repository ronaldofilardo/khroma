import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listIntegratorAssets } from '@/modules/hierarchy/server/manager-assets-service';
import { getIntegratorConsumersOverview } from '@/modules/hierarchy/server/gestor-integrator-overview-read';
import { listIntegratorChanges } from '@/modules/hierarchy/server/integrator-changes-read';
import { InventoryContainer } from '@/app/painel/gestores/components/inventory-container';
import { IntegratorConsumersOverview } from '@/app/painel/gestores/components/integrator-consumers-overview';
import { IntegratorChangesList } from '@/app/painel/components/integrator-changes-list';

export const metadata = {
  title: 'Inventário de Equipamentos — KHROMA CRM',
};

export default async function IntegratorInventoryPage({
  params,
}: {
  readonly params: Promise<{ readonly integratorId: string }>;
}) {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  const { integratorId } = await params;

  let summary;
  let overview;
  let changes;
  try {
    [summary, overview, changes] = await Promise.all([
      listIntegratorAssets(session, integratorId),
      getIntegratorConsumersOverview(session, integratorId),
      listIntegratorChanges(session, integratorId),
    ]);
  } catch {
    redirect('/painel/gestores');
  }

  return (
    <div className="flex flex-col gap-6">
      <InventoryContainer summary={summary} />
      <IntegratorConsumersOverview consumers={overview} />
      <IntegratorChangesList changes={changes} title="Alterações do Integrador" />
    </div>
  );
}
