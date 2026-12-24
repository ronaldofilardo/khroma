import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { getSupportOverview } from '@/modules/hierarchy/server/support-overview-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ManagersSection } from '@/app/painel/components/managers-section';
import { SupportRegionSummary } from '@/app/painel/gestores/components/support-region-summary';
import { SupportConsumersTable } from '@/app/painel/gestores/components/support-consumers-table';

export const metadata = { title: 'Gestores (Masters) — KHROMA CRM' };

type RawParams = { readonly ddd?: string; readonly search?: string };

export default async function GestoresPage({
  searchParams,
}: {
  readonly searchParams?: Promise<RawParams>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  const params = searchParams ? await searchParams : undefined;
  const ddd = typeof params?.ddd === 'string' && params.ddd.trim() !== '' ? params.ddd.trim() : undefined;
  const search = typeof params?.search === 'string' && params.search.trim() !== '' ? params.search.trim() : undefined;
  const isSuporte = session.role === 'SUPORTE';
  if (!isSuporte) {
    redirect('/painel');
  }

  const [hierarchyData, supportOverview] = await Promise.all([
    listHierarchy(session),
    getSupportOverview(session, { ddd, search }),
  ]);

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

      <ManagersSection managers={managers} unassignedIntegrators={unassignedIntegrators} />

      {supportOverview !== null && (
        <>
          <SupportRegionSummary regions={supportOverview.regions} />
          <SupportConsumersTable
            consumers={supportOverview.consumers}
            currentDdd={ddd}
            currentSearch={search}
          />
        </>
      )}
    </div>
  );
}
