import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { upsertDddRouteInputSchema } from '@/modules/leads/types';

/** Lista rotas de DDD cadastradas. */
export async function listDddRoutes(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.dddRoute.findMany({
      orderBy: { ddd: 'asc' },
    });
  });
}

/** Cria ou atualiza rota de DDD (exclusivo SUPORTE). */
export async function upsertDddRoute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'route:manage');
  const input = upsertDddRouteInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'route:manage', async (tx) => {
    const partner = await tx.organization.findUnique({
      where: { id: input.responsibleOrgId },
      select: { id: true, name: true, kind: true },
    });
    if (!partner || partner.kind !== 'PARCEIRA') {
      throw new ValidationError('Organização indicada não existe ou não é parceira.');
    }

    const route = await tx.dddRoute.upsert({
      where: { ddd: input.ddd },
      create: {
        ddd: input.ddd,
        regionName: input.regionName,
        responsibleType: input.responsibleType,
        responsibleOrgId: input.responsibleOrgId,
        active: input.active,
      },
      update: {
        regionName: input.regionName,
        responsibleType: input.responsibleType,
        responsibleOrgId: input.responsibleOrgId,
        active: input.active,
      },
    });

    return route;
  });
}
