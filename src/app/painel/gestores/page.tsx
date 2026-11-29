import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ManagersSection } from '@/app/painel/components/managers-section';

export const metadata = { title: 'Gestores (Masters) — KHROMA CRM' };

export default async function GestoresPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  const hierarchyData = await listHierarchy(session);
  const managers =
    'managers' in hierarchyData && Array.isArray(hierarchyData.managers) ? hierarchyData.managers : [];
  const unassignedIntegrators =
    'unassignedIntegrators' in hierarchyData && Array.isArray(hierarchyData.unassignedIntegrators)
      ? hierarchyData.unassignedIntegrators
      : [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Gestores (Masters)
        </Heading>
        <Text tone="secondary" className="mt-1">
          Parceiros responsáveis pela gestão regional ou comercial de carteiras de Integradores.
        </Text>
      </div>

      <ManagersSection
        managers={managers}
        unassignedIntegrators={unassignedIntegrators}
      />
    </div>
  );
}
