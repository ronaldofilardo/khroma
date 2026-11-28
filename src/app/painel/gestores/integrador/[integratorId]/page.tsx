import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listIntegratorAssets } from '@/modules/hierarchy/server/manager-assets-service';
import { InventoryContainer } from '@/app/painel/gestores/components/inventory-container';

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
  try {
    summary = await listIntegratorAssets(session, integratorId);
  } catch {
    redirect('/painel/gestores');
  }

  return (
    <div className="flex flex-col gap-6">
      <InventoryContainer summary={summary} />
    </div>
  );
}
