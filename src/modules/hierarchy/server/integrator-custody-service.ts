import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { notifyPortfolioLinkChanged } from './hierarchy-notification-hooks';
import { assertIntegratorEligibleForCustody } from './integrator-custody-guard';

const custodyInputSchema = z.object({
  integratorOrganizationId: z.string().uuid('ID do integrador inválido.'),
  reason: z.string().trim().min(5, 'Descreva o motivo (mínimo 5 caracteres).').max(500),
});

interface LockedIntegratorRow {
  readonly id: string;
  readonly manager_id: string | null;
  readonly in_custody: boolean;
}

/**
 * Coloca a carteira de um integrador em custódia imediata quando ele deixa a operação.
 * Exclusivo do SUPORTE; mantém contas e contratos dos consumidores finais ativos.
 */
export async function placeIntegratorInCustody(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'organization:update');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Apenas o SUPORTE pode colocar integradores em custódia.');
  }

  const parsed = custodyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para custódia.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'organization:update', async (tx) => {
    const lockedRows = await tx.$queryRaw<LockedIntegratorRow[]>`
      SELECT id, manager_id, in_custody
      FROM "organizations"
      WHERE id = ${input.integratorOrganizationId}::uuid
        AND kind = 'PARCEIRA'
        AND deleted_at IS NULL
      FOR UPDATE
    `;
    const locked = lockedRows[0];
    if (locked === undefined) throw new NotFoundError('Integrador não encontrado.');
    if (locked.in_custody) {
      throw new ConflictError('Este integrador já está em custódia.');
    }
    await assertIntegratorEligibleForCustody(tx, input.integratorOrganizationId);

    const users = await tx.user.findMany({
      where: {
        organizationId: input.integratorOrganizationId,
        role: { in: ['INTEGRADOR', 'FUNCIONARIO'] },
        deletedAt: null,
      },
      select: { id: true },
    });
    const userIds = users.map((userRow) => userRow.id);
    const now = new Date();

    if (userIds.length > 0) {
      await tx.user.updateMany({
        where: { id: { in: userIds } },
        data: { status: 'IN_CUSTODY' },
      });
      await tx.session.updateMany({
        where: { userId: { in: userIds }, revokedAt: null },
        data: { revokedAt: now },
      });
    }

    await tx.organization.update({
      where: { id: input.integratorOrganizationId },
      data: { inCustody: true, managerId: null },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'PLACE_INTEGRATOR_IN_CUSTODY',
        entityType: 'Organization',
        entityId: input.integratorOrganizationId,
        organizationId: input.integratorOrganizationId,
        correlationId: createCorrelationId(),
        before: { managerId: locked.manager_id, inCustody: locked.in_custody },
        after: {
          managerId: null,
          inCustody: true,
          departedUsers: userIds.length,
          reason: input.reason,
        },
      },
    });

    if (locked.manager_id) {
      await notifyPortfolioLinkChanged(tx, {
        targetOrgId: locked.manager_id, title: 'Integrador movido para custódia',
        body: 'Um integrador da sua carteira foi colocado em custódia pelo SUPORTE.',
        entityId: input.integratorOrganizationId, dedupeKey: `hierarchy:custody:${input.integratorOrganizationId}`,
        actorId: session.userId,
      });
    }
    return { integratorOrganizationId: input.integratorOrganizationId, inCustody: true };
  });
}
