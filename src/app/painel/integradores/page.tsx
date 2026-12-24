import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { listGestorPortfolioConsumers } from '@/modules/hierarchy/server/gestor-portfolio-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { IntegratorsSection } from '@/app/painel/components/integrators-section';

export const metadata = { title: 'Integradores & Clientes da Rede — KHROMA CRM' };

export default async function IntegradoresPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE' && session.role !== 'GESTOR') {
    redirect('/painel');
  }

  const canReadPortfolio = session.role === 'GESTOR' && hasRolePermission(session.role, 'conta:read');
  const [hierarchyData, portfolioData] = await Promise.all([
    listHierarchy(session),
    canReadPortfolio
      ? listGestorPortfolioConsumers(session)
      : Promise.resolve({ consumers: [], integrators: [], hasMore: false }),
  ]);

  const managers =
    'managers' in hierarchyData && Array.isArray(hierarchyData.managers) ? hierarchyData.managers : [];
  const integrators =
    'integrators' in hierarchyData && Array.isArray(hierarchyData.integrators)
      ? hierarchyData.integrators
      : [];
  const unassigned =
    'unassignedIntegrators' in hierarchyData && Array.isArray(hierarchyData.unassignedIntegrators)
      ? hierarchyData.unassignedIntegrators
      : [];

  const managerIntegrators = managers.flatMap((mgr) =>
    Array.isArray(mgr.integrators) ? mgr.integrators : [],
  );
  const allIntegrators = [...integrators, ...managerIntegrators, ...unassigned];
  const combinedIntegrators = Array.from(
    new Map(allIntegrators.map((integ) => [integ.id, integ])).values(),
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Integradores & Clientes da Rede
        </Heading>
        <Text tone="secondary" className="mt-1">
          Empresas responsáveis pela operação técnica e carteira de clientes finais atendidos na regional.
        </Text>
      </div>

      {portfolioData.hasMore ? (
        <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-pending-text)] bg-[var(--surface-card)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          Exibindo os primeiros 200 clientes finais da carteira em ordem alfabética. Use o filtro de busca para localizar contas específicas.
        </div>
      ) : null}

      <IntegratorsSection
        integrators={combinedIntegrators}
        managers={managers}
        isSupport={session.role === 'SUPORTE'}
        canCreate={hasRolePermission(session.role, 'organization:create')}
        consumers={portfolioData.consumers}
      />
    </div>
  );
}
