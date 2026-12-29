import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { createCorrelationId } from '@/lib/logger';
import type { Session } from '@/server/session';

const teamMemberStatusSchema = z.object({
  userId: z.string().uuid('ID do usuário inválido.'),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'DEPARTED']),
});

function canManageMember(
  session: Session,
  target: { readonly id: string; readonly role: string; readonly organizationId: string },
): boolean {
  if (target.id === session.userId) return false;
  if (session.role === 'SUPORTE') {
    return target.role === 'SUPORTE' || target.role === 'ESTOQUISTA' || target.role === 'PROCESSADOR';
  }
  if (session.role === 'GESTOR') {
    return target.role === 'COORDENADOR' && target.organizationId === session.organizationId;
  }
  if (session.role === 'INTEGRADOR') {
    return target.role === 'FUNCIONARIO' && target.organizationId === session.organizationId;
  }
  return false;
}

/** Altera o status individual de um membro de equipe e revoga sessões ao suspender/desligar. */
export async function setTeamMemberStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'user:create');

  const parsed = teamMemberStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para alterar status do usuário.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'user:create', async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: input.userId },
      select: { id: true, role: true, status: true, organizationId: true, deletedAt: true },
    });
    if (!target || target.deletedAt !== null) throw new NotFoundError('Usuário não encontrado.');
    if (!canManageMember(session, target)) {
      throw new ForbiddenError('Sem permissão para alterar o status deste usuário.');
    }
    if (target.status === input.status) {
      throw new ConflictError('O usuário já está com este status.');
    }

    const updated = await tx.user.update({
      where: { id: target.id },
      data: { status: input.status },
      select: { id: true, status: true, role: true, organizationId: true },
    });
    if (input.status !== 'ACTIVE') {
      await tx.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action: 'SET_TEAM_MEMBER_STATUS',
        entityType: 'User',
        entityId: target.id,
        organizationId: target.organizationId,
        correlationId: createCorrelationId(),
        before: { status: target.status },
        after: { status: input.status, role: target.role },
      },
    });
    return updated;
  });
}
