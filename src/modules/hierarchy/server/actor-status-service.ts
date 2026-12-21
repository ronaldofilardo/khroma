import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { toggleActorStatusInputSchema } from '@/modules/hierarchy/types';
import { notifyAccountStatusChanged } from './hierarchy-notification-hooks';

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
    if (org === null) throw new NotFoundError('Organização não encontrada.');

    const isCurrentlyActive = org.users.some((userRecord) => userRecord.status === 'ACTIVE');
    const newStatus = isCurrentlyActive ? 'SUSPENDED' : 'ACTIVE';

    await tx.user.updateMany({
      where: { organizationId: org.id, deletedAt: null },
      data: { status: newStatus },
    });

    if (newStatus === 'SUSPENDED') {
      const userIds = org.users.map((userRecord) => userRecord.id);
      await tx.session.updateMany({
        where: { userId: { in: userIds }, revokedAt: null },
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
