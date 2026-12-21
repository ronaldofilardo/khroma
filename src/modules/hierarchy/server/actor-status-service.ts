import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { toggleActorStatusInputSchema } from '@/modules/hierarchy/types';
import { notifyAccountStatusChanged } from './hierarchy-notification-hooks';

type ToggleOrgTarget = {
  readonly id: string;
  readonly kind: string;
  readonly managerId: string | null;
  readonly inCustody: boolean;
  readonly deletedAt: Date | null;
};

function assertToggleTargetAllowed(
  session: Session,
  org: ToggleOrgTarget | null,
): asserts org is ToggleOrgTarget {
  if (org === null || org.deletedAt !== null) {
    throw new NotFoundError('Organização não encontrada.');
  }
  if (org.kind !== 'PARCEIRA') {
    throw new ForbiddenError('Apenas organizações parceiras podem ter o status alternado.');
  }
  if (session.scope === 'INTEGRADOR') {
    throw new ForbiddenError('Integradores não podem alterar o status da organização.');
  }
  if (session.scope === 'GESTOR' && org.managerId !== session.organizationId) {
    throw new ForbiddenError('Organização fora da sua carteira.');
  }
  if (org.inCustody) {
    throw new ConflictError('Organização em custódia não pode ser reativada por este fluxo.');
  }
}

export async function toggleActorStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  const parsed = toggleActorStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: input.organizationId },
      include: { users: { where: { deletedAt: null } } },
    });
    assertToggleTargetAllowed(session, org);

    const eligibleUsers = org.users.filter((usr) => {
      const toggleableStatus = usr.status === 'ACTIVE' || usr.status === 'SUSPENDED';
      const allowedRole =
        session.scope !== 'GESTOR' || usr.role === 'INTEGRADOR' || usr.role === 'FUNCIONARIO';
      return toggleableStatus && allowedRole;
    });
    if (eligibleUsers.length === 0) {
      throw new ConflictError('Organização sem usuários ativos ou suspensos para alternar status.');
    }

    const isCurrentlyActive = eligibleUsers.some((usr) => usr.status === 'ACTIVE');
    const newStatus = isCurrentlyActive ? 'SUSPENDED' : 'ACTIVE';
    const roleFilter =
      session.scope === 'GESTOR' ? { role: { in: ['INTEGRADOR' as const, 'FUNCIONARIO' as const] } } : {};

    const updatedUsers = await tx.user.updateMany({
      where: { organizationId: org.id, deletedAt: null, status: { in: ['ACTIVE', 'SUSPENDED'] }, ...roleFilter },
      data: { status: newStatus },
    });
    if (updatedUsers.count === 0) {
      throw new ForbiddenError('Nenhum usuário elegível foi atualizado.');
    }

    if (newStatus === 'SUSPENDED') {
      await tx.session.updateMany({
        where: { userId: { in: eligibleUsers.map((usr) => usr.id) }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: newStatus === 'ACTIVE' ? 'ACTIVATE_ORGANIZATION' : 'INACTIVATE_ORGANIZATION',
        entityType: 'Organization',
        entityId: org.id,
        organizationId: org.id,
        correlationId: createCorrelationId(),
        before: { status: isCurrentlyActive ? 'ACTIVE' : 'SUSPENDED' },
        after: { status: newStatus },
      },
    });
    if (newStatus === 'ACTIVE') {
      await notifyAccountStatusChanged(tx, {
        targetOrgId: org.id, title: 'Organização reativada',
        body: 'O acesso da sua organização foi reativado.', entityId: org.id,
        dedupeKey: `hierarchy:reactivated:${org.id}`, actorId: session.userId,
      });
    }
    return { id: org.id, status: newStatus };
  });
}
