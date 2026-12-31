import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listIntegratorAssets } from '@/modules/hierarchy/server/manager-assets-service';
import { getIntegratorConsumersOverview } from '@/modules/hierarchy/server/gestor-integrator-overview-read';
import { listIntegratorChanges } from '@/modules/hierarchy/server/integrator-changes-read';
import { getGestorIntegratorHealthDetail } from '@/modules/billing/server/gestor-health-read-service';
import { getGestorIntegratorB2bSummary } from '@/modules/billing/server/gestor-integrator-b2b-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatUpdatedAtPtBr } from '@/app/painel/components/gestor-health-semaphore-badge';
import { IntegratorDetailTabs } from '@/app/painel/gestores/components/integrator-detail-tabs';

export const metadata = {
  title: 'Detalhe do Integrador',
};

function resolveInitialTab(rawTab: string | undefined) {
  if (rawTab === 'financeiro-b2b' || rawTab === 'clientes' || rawTab === 'equipamentos' || rawTab === 'alteracoes') return rawTab;
  return 'saude';
}

export default async function IntegratorInventoryPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ readonly integratorId: string }>;
  readonly searchParams?: Promise<{ readonly aba?: string }>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const { integratorId } = await params;
  const query = searchParams ? await searchParams : undefined;
  const fallbackHref = session.role === 'GESTOR' ? '/painel/saude-financeira' : '/painel/gestores';

  let loaded;
  try {
    const [summary, overview, changes, healthDetail, b2bSummary] = await Promise.all([
      listIntegratorAssets(session, integratorId),
      getIntegratorConsumersOverview(session, integratorId),
      listIntegratorChanges(session, integratorId),
      getGestorIntegratorHealthDetail(session, integratorId),
      getGestorIntegratorB2bSummary(session, integratorId),
    ]);
    loaded = { summary, overview, changes, healthDetail, b2bSummary };
  } catch {
    redirect(fallbackHref);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Heading as="h1" variant="h2">
            {loaded.healthDetail.integrator.integratorName}
          </Heading>
          <Text tone="secondary" className="mt-1">
            Saúde operacional, financeiro B2B, equipamentos e histórico de alterações.
          </Text>
        </div>
        <Text tone="muted" className="text-xs">
          Atualizado em {formatUpdatedAtPtBr(loaded.healthDetail.updatedAtIso)}
        </Text>
      </div>
      <IntegratorDetailTabs
        integratorId={integratorId}
        initialTab={resolveInitialTab(query?.aba)}
        healthDetail={loaded.healthDetail}
        b2bSummary={loaded.b2bSummary}
        consumers={loaded.overview}
        summary={loaded.summary}
        changes={loaded.changes}
      />
    </div>
  );
}
