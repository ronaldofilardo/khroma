import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listConsumerCountsByIntegrator, listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { listGestorPortfolioConsumers } from '@/modules/hierarchy/server/gestor-portfolio-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { IntegratorsSection } from '@/app/painel/components/integrators-section';
import { PortfolioPagination } from './components/portfolio-pagination';
import { PortfolioSearchBar } from './components/portfolio-search-bar';

export const metadata = { title: 'Integradores & Clientes da Rede' };

type IntegradoresSearchParams = { readonly pagina?: string; readonly busca?: string; readonly integrador?: string };

function parsePageParam(rawPage: string | undefined): number {
  const parsed = Number(rawPage);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.trunc(parsed) : 1;
}

function normalizeParam(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

const EMPTY_PORTFOLIO = {
  consumers: [], integrators: [], consumerCountsByIntegrator: {} as Record<string, number>,
  hasMore: false, totalCount: 0, page: 1, pageSize: 50, totalPages: 1,
};

function extractHierarchyLists(hierarchyData: Awaited<ReturnType<typeof listHierarchy>>) {
  const managers = 'managers' in hierarchyData ? (hierarchyData.managers ?? []) : [];
  const integrators = 'integrators' in hierarchyData ? (hierarchyData.integrators ?? []) : [];
  const unassigned =
    'unassignedIntegrators' in hierarchyData ? (hierarchyData.unassignedIntegrators ?? []) : [];
  const managerIntegrators = managers.flatMap((mgr) => mgr.integrators ?? []);
  const combinedIntegrators = Array.from(
    new Map([...integrators, ...managerIntegrators, ...unassigned].map((integ) => [integ.id, integ])).values(),
  );
  return { managers, combinedIntegrators };
}

export default async function IntegradoresPage({
  searchParams,
}: {
  readonly searchParams?: Promise<IntegradoresSearchParams>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'SUPORTE' && session.role !== 'GESTOR') redirect('/painel');

  const params = await searchParams;
  const page = parsePageParam(params?.pagina);
  const search = normalizeParam(params?.busca);
  const integratorId = normalizeParam(params?.integrador);

  const canReadPortfolio = session.role === 'GESTOR' && hasRolePermission(session.role, 'conta:read');
  const [hierarchyData, portfolioData] = await Promise.all([
    listHierarchy(session),
    canReadPortfolio
      ? listGestorPortfolioConsumers(session, { page, search, integratorId })
      : Promise.resolve(EMPTY_PORTFOLIO),
  ]);
  const { managers, combinedIntegrators } = extractHierarchyLists(hierarchyData);
  const canReadSupportCounts = session.role === 'SUPORTE' && hasRolePermission(session.role, 'conta:read');
  const consumerCountsByIntegrator = canReadPortfolio
    ? portfolioData.consumerCountsByIntegrator
    : canReadSupportCounts
      ? await listConsumerCountsByIntegrator(session, combinedIntegrators.map((integ) => integ.id))
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">Integradores & Clientes da Rede</Heading>
        <Text tone="secondary" className="mt-1">
          Empresas responsáveis pela operação técnica e carteira de clientes finais atendidos na regional.
        </Text>
      </div>

      {canReadPortfolio ? (
        <PortfolioSearchBar search={search} integratorId={integratorId} totalCount={portfolioData.totalCount} />
      ) : null}

      <IntegratorsSection
        integrators={combinedIntegrators}
        managers={managers}
        isSupport={session.role === 'SUPORTE'}
        canCreate={hasRolePermission(session.role, 'organization:create')}
        consumers={portfolioData.consumers}
        consumerCountsByIntegrator={consumerCountsByIntegrator}
      />

      {canReadPortfolio ? (
        <PortfolioPagination
          page={portfolioData.page}
          totalPages={portfolioData.totalPages}
          totalCount={portfolioData.totalCount}
          search={search}
          integratorId={integratorId}
        />
      ) : null}
    </div>
  );
}
