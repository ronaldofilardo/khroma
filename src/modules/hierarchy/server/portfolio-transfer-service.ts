import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { getTransferValidationError } from '@/modules/hierarchy/domain/hierarchy-manager-rules';
import { canTransferPortfolio } from '@/modules/hierarchy/domain/hierarchy-actor-rules';
import { transferPortfolioInputSchema } from '@/modules/hierarchy/types';
import { notifyAccountStatusChanged, notifyPortfolioLinkChanged } from './hierarchy-notification-hooks';
import { departOriginManagerTeam } from './portfolio-transfer-departure';
import { transferActiveDddRoutes } from './portfolio-transfer-routes';

export async function transferPortfolio(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  if (!canTransferPortfolio(session.role)) {
    throw new ForbiddenError('Apenas o SUPORTE pode realizar transferência de carteira.');
  }

  const parsed = transferPortfolioInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para transferência.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const organizations = await tx.organization.findMany({
      where: {
        id: { in: [input.fromManagerOrgId, input.toManagerOrgId] },
        kind: 'PARCEIRA',
        deletedAt: null,
      },
      select: {
        id: true,
        users: {
          where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
          select: { id: true },
        },
      },
    });
    const origin = organizations.find((org) => org.id === input.fromManagerOrgId);
    const destination = organizations.find((org) => org.id === input.toManagerOrgId);

    const validationError = getTransferValidationError({
      sameOrganization: input.fromManagerOrgId === input.toManagerOrgId,
      originExists: origin !== undefined,
      destinationExists: destination !== undefined,
      originHasActiveManager: (origin?.users.length ?? 0) > 0,
      destinationHasActiveManager: (destination?.users.length ?? 0) > 0,
    });
    if (validationError !== null) {
      throw new ValidationError(validationError);
    }

    const integratorsToMove = await tx.organization.findMany({
      where: { managerId: input.fromManagerOrgId, deletedAt: null },
      select: { id: true },
    });

    const updatedCount = await tx.organization.updateMany({
      where: { managerId: input.fromManagerOrgId, deletedAt: null },
      data: { managerId: input.toManagerOrgId, inCustody: false },
    });

    await departOriginManagerTeam(tx, input.fromManagerOrgId);
    const transferredRoutesCount = await transferActiveDddRoutes(
      tx, input.fromManagerOrgId, input.toManagerOrgId, session.userId,
    );

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'TRANSFER_PORTFOLIO',
        entityType: 'Organization',
        entityId: input.fromManagerOrgId,
        organizationId: session.organizationId,
        correlationId: createCorrelationId(),
        before: {
          managerId: input.fromManagerOrgId,
          integratorIds: integratorsToMove.map((org) => org.id),
          originManagerStatus: 'ACTIVE',
        },
        after: {
          managerId: input.toManagerOrgId,
          fromManagerOrgId: input.fromManagerOrgId,
          toManagerOrgId: input.toManagerOrgId,
          transferredCount: updatedCount.count,
          transferredRoutesCount,
          originManagerStatus: 'DEPARTED',
          reason: input.reason,
        },
      },
    });

    await notifyPortfolioLinkChanged(tx, {
      targetOrgId: input.toManagerOrgId, title: `Carteira transferida (${updatedCount.count})`,
      body: `${updatedCount.count} integrador(es) foram transferidos para sua carteira.`,
      entityId: input.toManagerOrgId, dedupeKey: `hierarchy:transfer:${input.fromManagerOrgId}:${input.toManagerOrgId}`,
      groupCount: updatedCount.count, actorId: session.userId,
    });
    for (const transferred of integratorsToMove) {
      await notifyAccountStatusChanged(tx, {
        targetOrgId: transferred.id, title: 'Mudança de gestor responsável',
        body: 'Sua carteira foi transferida para um novo gestor.', entityId: transferred.id,
        dedupeKey: `hierarchy:moved:${transferred.id}:${input.toManagerOrgId}`, actorId: session.userId,
      });
    }
    return { transferredCount: updatedCount.count };
  });
}
