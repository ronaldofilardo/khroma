import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listFaturamentoPanel } from '@/modules/billing/server/faturamento-panel-read-service';
import { listScopedComodatoCharges } from '@/modules/billing/server/comodato-admin-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { FaturamentoSections } from './faturamento-sections';
import type { ChargeStatus } from '@prisma/client';

export const metadata = { title: 'Central de Faturamento & Saúde — KHROMA CRM' };

type RawParams = {
  readonly period?: string;
  readonly status?: string;
  readonly integratorId?: string;
  readonly consumerQuery?: string;
};

type PageProps = {
  readonly searchParams?: Promise<RawParams>;
};

function parseSearchParams(params: RawParams | undefined) {
  const period = typeof params?.period === 'string' ? params.period : undefined;
  const statusParam = typeof params?.status === 'string' ? params.status : undefined;
  const chargeStatus = statusParam ? ([statusParam] as ChargeStatus[]) : undefined;
  const integratorId = typeof params?.integratorId === 'string' ? params.integratorId : undefined;
  const consumerQuery = typeof params?.consumerQuery === 'string' ? params.consumerQuery : undefined;
  return { period, statusParam, chargeStatus, integratorId, consumerQuery };
}

export default async function FaturamentoPage({ searchParams }: PageProps) {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (!hasRolePermission(session.role, 'billing:read')) {
    redirect('/painel');
  }

  const query = parseSearchParams(searchParams ? await searchParams : undefined);
  const [data, comodatoBoletos] = await Promise.all([
    listFaturamentoPanel(session, {
      period: query.period,
      chargeStatus: query.chargeStatus,
      integratorId: query.integratorId,
      consumerQuery: query.consumerQuery,
    }),
    listScopedComodatoCharges(session),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Central de Faturamento & Saúde Financeira
        </Heading>
        <Text tone="secondary" className="mt-1">
          Visão unificada de ativações, cobranças e repasses por gestor, integrador e consumidor.
        </Text>
      </div>

      <FaturamentoSections
        data={data}
        comodatoBoletos={comodatoBoletos}
        currentPeriod={query.period}
        currentStatus={query.statusParam}
        currentIntegratorId={query.integratorId}
        currentConsumerQuery={query.consumerQuery}
      />
    </div>
  );
}
