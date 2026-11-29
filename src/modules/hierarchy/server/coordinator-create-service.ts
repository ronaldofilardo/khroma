import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { createPasswordHash } from '@/server/password';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { canCreateActor } from '@/modules/hierarchy/domain/hierarchy-actor-rules';
import { getCoordinatorValidationError } from '@/modules/hierarchy/domain/coordinator-rules';
import { createCoordinatorInputSchema } from '@/modules/hierarchy/types';

export async function createCoordinator(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'user:create');
  if (!canCreateActor(session.role, 'COORDENADOR')) {
    throw new ForbiddenError('Sem permissão para cadastrar Coordenadores.');
  }

  const parsed = createCoordinatorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Coordenador.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const targetOrgId = session.role === 'GESTOR' ? session.organizationId : input.managerOrganizationId;
  if (!targetOrgId) {
    throw new ValidationError('Organização do Gestor é obrigatória.');
  }

  return executeTenantTransaction(session, 'user:create', async (tx) => {
    const targetOrg = await tx.organization.findUnique({
      where: { id: targetOrgId },
      select: {
        id: true,
        kind: true,
        managerId: true,
        deletedAt: true,
        users: {
          where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
          select: { id: true },
        },
      },
    });

    const validationError = getCoordinatorValidationError({
      organizationExists: targetOrg !== null,
      isPartnerKind: targetOrg?.kind === 'PARCEIRA',
      isNotDeleted: targetOrg !== null && targetOrg.deletedAt === null,
      isManagerOrg: targetOrg !== null && targetOrg.managerId === null,
      hasActiveManager: targetOrg !== null && targetOrg.users.length > 0,
    });
    if (validationError !== null) {
      throw new ValidationError(validationError);
    }

    const existingUser = await tx.user.findUnique({
      where: { email: input.email.toLowerCase() },
      select: { id: true },
    });
    if (existingUser !== null) {
      throw new ConflictError('E-mail já cadastrado.');
    }

    const passwordHash = await createPasswordHash(input.password);
    const user = await tx.user.create({
      data: {
        organizationId: targetOrgId,
        email: input.email.toLowerCase(),
        fullName: input.fullName,
        passwordHash,
        role: 'COORDENADOR',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'CREATE_COORDINATOR',
        entityType: 'User',
        entityId: user.id,
        organizationId: targetOrgId,
        correlationId: createCorrelationId(),
        after: { email: user.email, fullName: user.fullName, role: user.role },
      },
    });

    return { user };
  });
}
