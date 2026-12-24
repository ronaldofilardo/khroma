import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listComodatoWithdrawals } from '@/modules/billing/server/comodato-withdrawal-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { type FaturamentoRawParams } from './faturamento-suporte-loader';
import { FaturamentoContent } from './components/faturamento-content';
import { FaturamentoSkeleton } from './components/faturamento-skeleton';
import { AccessStateSyncButton } from './components/access-state-sync-button';
import { ComodatoWithdrawalsSection } from '@/app/painel/equipamentos/components/comodato-withdrawals-section';

export const metadata = { title: 'Central de Faturamento & Saúde — KHROMA CRM' };

function resolvePeriod(period?: string): string {
  return period && /^\d{4}-(0[1-9]|1[0-2])$/.test(period) ? period : new Date().toISOString().slice(0, 7);
}

function readStringParam(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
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
  if (session.role !== 'SUPORTE' || !hasRolePermission(session.role, 'billing:read')) redirect('/painel');

  const params = searchParams ? await searchParams : undefined;
  const period = readStringParam(params?.period);
  const statusParam = readStringParam(params?.status);
  const integratorId = readStringParam(params?.integratorId);
  const consumerQuery = readStringParam(params?.consumerQuery);

  const canSyncAccessState =
    session.scope === 'SUPORTE' && hasRolePermission(session.role, 'closing:emit');
  const showWithdrawals = session.scope === 'SUPORTE' || session.scope === 'GESTOR';
  const withdrawalsPayload = showWithdrawals ? await listComodatoWithdrawals(session) : null;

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
      {withdrawalsPayload ? (
        <ComodatoWithdrawalsSection
          payload={withdrawalsPayload}
          canStart={session.scope === 'SUPORTE'}
          canReinstall={session.scope === 'SUPORTE'}
          canApplyPenalty={session.scope === 'SUPORTE'}
        />
      ) : null}
    </div>
  );
}
