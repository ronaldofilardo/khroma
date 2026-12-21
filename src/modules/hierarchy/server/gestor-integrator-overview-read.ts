import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import { queryChargeHealthRows } from '@/modules/billing/server/gestor-health-repository';
import {
  mapConsumerOverviewRow,
  pickLatestChargeByConsumer,
  type IntegratorConsumerOverviewDto,
} from './gestor-integrator-overview-mapper';
import type { Session } from '@/server/session';

export type { IntegratorConsumerOverviewDto };

/** Visão consolidada de dados, saúde de parcelas (sem valores) e licenças dos consumidores finais. */
export async function getIntegratorConsumersOverview(
  session: Session,
  integratorId: string,
  now: Date = new Date(),
): Promise<IntegratorConsumerOverviewDto[]> {
  assertAuthorized(session, 'billing:read');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao Gestor ou Suporte.');
  }

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const integrator = await tx.organization.findFirst({
      where: { id: integratorId, deletedAt: null },
      select: { id: true, managerId: true },
    });
    if (integrator === null) throw new NotFoundError('Integrador não encontrado.');
    if (session.role === 'GESTOR' && integrator.managerId !== session.organizationId) {
      throw new ForbiddenError('Integrador fora da sua carteira.');
    }

    const [accounts, chargeRows] = await Promise.all([
      tx.consumerAccount.findMany({
        where: { organizationId: integratorId, deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          items: { where: { deletedAt: null }, include: { product: { select: { name: true } } } },
        },
      }),
      queryChargeHealthRows(tx, [integratorId]),
    ]);

    const latestByConsumer = pickLatestChargeByConsumer(chargeRows);
    return accounts.map((account) =>
      mapConsumerOverviewRow(account, latestByConsumer.get(account.id) ?? null, now),
    );
  });
}
