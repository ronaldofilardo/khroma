import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { updateManagerInputSchema } from '@/modules/hierarchy/types';
import { upsertManagerDddRoutes } from './manager-ddd-route-service';

export async function updateManager(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');

  const parsed = updateManagerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Gestor.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: input.id },
      include: { users: { where: { role: 'GESTOR', deletedAt: null } } },
    });
    if (org === null) throw new NotFoundError('Gestor não encontrado.');

    const titularUser = org.users[0];
    if (titularUser && titularUser.email.toLowerCase() !== input.email.toLowerCase()) {
      const existingEmail = await tx.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
      if (existingEmail !== null) {
        throw new ConflictError('E-mail já cadastrado para outro usuário.');
      }
    }

    const updatedOrg = await tx.organization.update({
      where: { id: org.id },
      data: {
        name: input.name,
        isDistributor: input.isDistributor,
        commissionPercent: input.commissionPercent ?? org.commissionPercent,
      },
    });

    if (titularUser) {
      await tx.user.update({
        where: { id: titularUser.id },
        data: {
          fullName: input.fullName,
          email: input.email.toLowerCase(),
        },
      });
    }

    if (input.assignedDdds !== undefined) {
      await tx.dddRoute.deleteMany({
        where: { responsibleOrgId: org.id },
      });

      const region = input.regionName || input.name;
      await upsertManagerDddRoutes(tx, org.id, region, input.assignedDdds);
    }

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'UPDATE_MANAGER',
        entityType: 'Organization',
        entityId: org.id,
        organizationId: org.id,
        correlationId: createCorrelationId(),
        before: { name: org.name, isDistributor: org.isDistributor },
        after: { name: updatedOrg.name, isDistributor: updatedOrg.isDistributor },
      },
    });

    return updatedOrg;
  });
}
