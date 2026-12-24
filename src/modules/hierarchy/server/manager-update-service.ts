import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { updateManagerInputSchema } from '@/modules/hierarchy/types';
import {
  buildManagerAuditDiff,
  buildManagerOrgUpdateData,
  syncManagerDddsOnUpdate,
} from './manager-update-ddd-sync';

export async function updateManager(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas o SUPORTE pode alterar Gestores.');
  }

  const parsed = updateManagerInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Gestor.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: input.id },
      include: {
        users: {
          where: { role: 'GESTOR', deletedAt: null },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (org === null || org.deletedAt !== null || org.kind !== 'PARCEIRA') {
      throw new NotFoundError('Gestor não encontrado.');
    }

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
      data: buildManagerOrgUpdateData(input, org.commissionPercent),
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

    const dddDiff = await syncManagerDddsOnUpdate(tx, {
      orgId: org.id,
      region: input.regionName || input.name,
      assignedDdds: input.assignedDdds,
    });

    const auditDiff = buildManagerAuditDiff({
      beforeOrg: org,
      afterOrg: updatedOrg,
      titularBefore: titularUser,
      fullName: input.fullName,
      email: input.email,
      dddDiff,
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'UPDATE_MANAGER',
        entityType: 'Organization',
        entityId: org.id,
        organizationId: org.id,
        correlationId: createCorrelationId(),
        ...auditDiff,
      },
    });

    return updatedOrg;
  });
}
