import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { type FaturamentoRawParams } from './faturamento-suporte-loader';
import { FaturamentoContent } from './components/faturamento-content';
import { FaturamentoSkeleton } from './components/faturamento-skeleton';
import { AccessStateSyncButton } from './components/access-state-sync-button';

export const metadata = { title: 'Central de Faturamento & Saúde — KHROMA CRM' };

function resolvePeriod(period?: string): string {
  return period && /^\d{4}-(0[1-9]|1[0-2])$/.test(period) ? period : new Date().toISOString().slice(0, 7);
}

export default async function FaturamentoPage({
  searchParams,
}: {
  readonly searchParams?: Promise<FaturamentoRawParams>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (!hasRolePermission(session.role, 'billing:read')) redirect('/painel');

  const params = searchParams ? await searchParams : undefined;
  const period = typeof params?.period === 'string' ? params.period : undefined;
  const statusParam = typeof params?.status === 'string' ? params.status : undefined;
  const integratorId = typeof params?.integratorId === 'string' ? params.integratorId : undefined;
  const consumerQuery = typeof params?.consumerQuery === 'string' ? params.consumerQuery : undefined;

  const canSyncAccessState =
    session.scope === 'SUPORTE' && hasRolePermission(session.role, 'closing:emit');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">Central de Faturamento & Saúde Financeira</Heading>
          <Text tone="secondary" className="mt-1">
            Visão unificada de ativações (1ªs licenças), fechamentos diários, cobranças e repasses.
          </Text>
        </div>
        {canSyncAccessState ? <AccessStateSyncButton /> : null}
      </div>
      <Suspense fallback={<FaturamentoSkeleton />}>
        <FaturamentoContent
          session={session}
          params={params}
          activePeriod={resolvePeriod(period)}
          currentPeriod={period}
          currentStatus={statusParam}
          currentIntegratorId={integratorId}
          currentConsumerQuery={consumerQuery}
        />
      </Suspense>
    </div>
  );
}
