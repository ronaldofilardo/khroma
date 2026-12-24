import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { createPasswordHash } from '@/server/password';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';
import { canCreateActor } from '@/modules/hierarchy/domain/hierarchy-actor-rules';
import { createEmployeeInputSchema } from '@/modules/hierarchy/types';

export async function createEmployee(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'user:create');
  if (!canCreateActor(session.role, 'FUNCIONARIO')) {
    throw new ForbiddenError('Sem permissão para cadastrar Funcionários.');
  }

  const parsed = createEmployeeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Funcionário.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const targetOrgId = session.role === 'INTEGRADOR' ? session.organizationId : input.integratorOrganizationId;
  if (!targetOrgId) {
    throw new ValidationError('Organização do Integrador é obrigatória.');
  }

  return executeTenantTransaction(session, 'user:create', async (tx) => {
    const targetOrg = await tx.organization.findUnique({
      where: { id: targetOrgId },
      select: {
        id: true, kind: true, managerId: true, deletedAt: true,
        users: { where: { deletedAt: null }, select: { role: true } },
      },
    });
    if (!targetOrg || targetOrg.deletedAt !== null || targetOrg.kind !== 'PARCEIRA') {
      throw new ValidationError('Organização do Integrador não encontrada ou inativa.');
    }
    if (session.role === 'GESTOR' && targetOrg.managerId !== session.organizationId) {
      throw new ForbiddenError('Integrador fora da sua carteira.');
    }
    if (targetOrg.users.some((usr) => usr.role === 'GESTOR') || !targetOrg.users.some((usr) => usr.role === 'INTEGRADOR')) {
      throw new ValidationError('Organização alvo não é um integrador válido.');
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
        role: 'FUNCIONARIO',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'CREATE_EMPLOYEE',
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
