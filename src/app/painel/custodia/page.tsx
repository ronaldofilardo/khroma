import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { CustodyAssignSection } from '@/app/painel/components/custody-assign-section';
import { TransferSection } from '@/app/painel/components/transfer-section';

export const metadata = { title: 'Carteiras em Custódia & Transferência — KHROMA CRM' };

export default async function CustodiaPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const hierarchyData = await listHierarchy(session);
  const managers =
    'managers' in hierarchyData && Array.isArray(hierarchyData.managers) ? hierarchyData.managers : [];
  const unassigned =
    'unassignedIntegrators' in hierarchyData && Array.isArray(hierarchyData.unassignedIntegrators)
      ? hierarchyData.unassignedIntegrators
      : [];

  const managerOptions = managers.map((managerOrg) => ({
    id: managerOrg.id,
    name: managerOrg.name,
    integratorCount: managerOrg.integrators.length,
  }));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Carteiras em Custódia & Transferência
        </Heading>
        <Text tone="secondary" className="mt-1">
          Governança de integradores sem Gestor titular e transferência atômica de carteiras.
        </Text>
      </div>

      <CustodyAssignSection integrators={unassigned} managers={managerOptions} />

      <TransferSection managers={managerOptions} />

      {managers.length < 2 && (
        <div className="rounded border border-dashed p-6 text-center text-sm text-[var(--color-text-secondary)]">
          São necessários ao menos 2 Gestores cadastrados para habilitar a transferência de carteira.
        </div>
      )}
    </div>
  );
}
