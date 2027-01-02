import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { getAssignmentValidationError } from '@/modules/hierarchy/domain/hierarchy-manager-rules';
import { assignIntegratorInputSchema } from '@/modules/hierarchy/types';
import { notifyAccountStatusChanged, notifyPortfolioLinkChanged } from './hierarchy-notification-hooks';
import { reactivateCustodiedUsers } from './integrator-custody-reactivate';

/**
 * Atribui integrador em custódia direta a um Gestor titular (F9).
 * Ação exclusiva do SUPORTE, auditada com before e after.
 */
export async function assignIntegratorToManager(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas o SUPORTE pode atribuir integradores em custódia.');
  }

  const parsed = assignIntegratorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para atribuição.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const integrator = await tx.organization.findFirst({
      where: { id: input.integratorOrganizationId, kind: 'PARCEIRA', deletedAt: null },
      select: { id: true, managerId: true, inCustody: true },
    });
    const destination = await tx.organization.findFirst({
      where: { id: input.managerOrganizationId, kind: 'PARCEIRA', deletedAt: null },
      select: {
        id: true,
        users: {
          where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
          select: { id: true },
        },
      },
    });

    const validationError = getAssignmentValidationError({
      integratorExists: integrator !== null,
      integratorHasManager: (integrator?.managerId ?? null) !== null,
      destinationExists: destination !== null,
      destinationHasActiveManager: (destination?.users.length ?? 0) > 0,
    });
    if (validationError !== null) {
      throw new ValidationError(validationError);
    }

    const before = {
      managerId: integrator?.managerId ?? null,
      inCustody: integrator?.inCustody ?? true,
    };

    await tx.organization.update({
      where: { id: input.integratorOrganizationId },
      data: { managerId: input.managerOrganizationId, inCustody: false },
    });
    const reactivatedUsersCount = await reactivateCustodiedUsers(tx, input.integratorOrganizationId);

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'ASSIGN_INTEGRATOR_TO_MANAGER',
        entityType: 'Organization',
        entityId: input.integratorOrganizationId,
        organizationId: input.integratorOrganizationId,
        correlationId: createCorrelationId(),
        before,
        after: {
          managerId: input.managerOrganizationId,
          inCustody: false,
          reactivatedUsersCount,
          reason: input.reason ?? null,
        },
      },
    });

    await notifyPortfolioLinkChanged(tx, {
      targetOrgId: input.managerOrganizationId, title: 'Novo integrador vinculado à carteira',
      body: 'Um integrador em custódia foi atribuído à sua carteira.', entityId: input.integratorOrganizationId,
      dedupeKey: `hierarchy:assigned:${input.integratorOrganizationId}:${input.managerOrganizationId}`, actorId: session.userId,
    });
    await notifyAccountStatusChanged(tx, {
      targetOrgId: input.integratorOrganizationId, title: 'Vínculo de gestão atualizado',
      body: 'Sua organização foi vinculada a um novo gestor.', entityId: input.integratorOrganizationId,
      dedupeKey: `hierarchy:manager-link:${input.integratorOrganizationId}:${input.managerOrganizationId}`, actorId: session.userId,
    });
    return { integratorOrganizationId: input.integratorOrganizationId };
  });
}
