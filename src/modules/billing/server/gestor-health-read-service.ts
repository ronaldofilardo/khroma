import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import { loadGestorHealthDataset } from './gestor-health-repository';
import { aggregatePortfolioHealth, buildEvolution6Months } from './gestor-health-aggregator';
import type {
  GestorIntegratorDetailHealthDto,
  GestorPortfolioHealthDto,
} from './gestor-health-read-types';

export type {
  GestorAttentionCounts,
  GestorConsumerAttentionDto,
  GestorIntegratorDetailHealthDto,
  GestorIntegratorHealthDto,
  GestorPortfolioHealthDto,
  GestorPortfolioKpis,
} from './gestor-health-read-types';

function assertGestorOrSupport(session: Session): void {
  assertAuthorized(session, 'billing:read');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao Gestor ou Suporte.');
  }
}

export async function queryGestorPortfolioHealthInTx(
  tx: TenantTransaction,
  session: Session,
  now: Date = new Date(),
): Promise<GestorPortfolioHealthDto> {
  const dataset = await loadGestorHealthDataset(tx, session);
  return aggregatePortfolioHealth(dataset, now);
}

export async function getGestorPortfolioHealth(
  session: Session,
  now: Date = new Date(),
): Promise<GestorPortfolioHealthDto> {
  assertGestorOrSupport(session);
  return executeTenantTransaction(session, 'billing:read', (tx) =>
    queryGestorPortfolioHealthInTx(tx, session, now),
  );
}

export async function getGestorIntegratorHealthDetail(
  session: Session,
  integratorId: string,
  now: Date = new Date(),
): Promise<GestorIntegratorDetailHealthDto> {
  assertGestorOrSupport(session);
  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const dataset = await loadGestorHealthDataset(tx, session, integratorId);
    const portfolio = aggregatePortfolioHealth(dataset, now);
    const integrator = portfolio.integrators[0];
    if (!integrator) throw new NotFoundError('Integrador não encontrado ou fora da sua carteira.');
    return {
      updatedAtIso: now.toISOString(),
      integrator,
      evolution6Months: buildEvolution6Months(dataset, now),
    };
  });
}
