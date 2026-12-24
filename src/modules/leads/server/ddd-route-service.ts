import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { upsertDddRouteInputSchema } from '@/modules/leads/types';

/** Lista rotas de DDD cadastradas (SUPORTE vê todas; parceiro vê apenas as próprias). */
export async function listDddRoutes(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.dddRoute.findMany({
      where: session.role === 'SUPORTE' ? undefined : { responsibleOrgId: session.organizationId },
      orderBy: { ddd: 'asc' },
    });
  });
}

/** Cria ou atualiza rota de DDD (exclusivo SUPORTE). */
export async function upsertDddRoute(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'route:manage');
  const input = upsertDddRouteInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'route:manage', async (tx) => {
    const partner = await tx.organization.findFirst({
      where: { id: input.responsibleOrgId, kind: 'PARCEIRA', deletedAt: null },
      select: { id: true, name: true, kind: true },
    });
    if (!partner) {
      throw new ValidationError('Organização indicada não existe, está inativa ou não é parceira.');
    }

    const previous = await tx.dddRoute.findUnique({
      where: { ddd: input.ddd },
      select: {
        id: true,
        regionName: true,
        responsibleType: true,
        responsibleOrgId: true,
        active: true,
      },
    });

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

    await recordAudit(tx, session.userId, input.responsibleOrgId, {
      action: 'UPSERT_DDD_ROUTE',
      entityType: 'DddRoute',
      entityId: route.id,
      before: previous,
      after: {
        ddd: route.ddd,
        regionName: route.regionName,
        responsibleType: route.responsibleType,
        responsibleOrgId: route.responsibleOrgId,
        active: route.active,
      },
    });

    return route;
  });
}
