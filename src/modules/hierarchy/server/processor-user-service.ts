import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { createPasswordHash } from '@/server/password';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';

const createProcessorUserSchema = z.object({
  organizationName: z.string().trim().min(2, 'Informe o nome da empresa processadora.').max(160),
  fullName: z.string().trim().min(2, 'Informe o nome completo.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  password: z.string().min(12, 'A senha deve ter no mínimo 12 caracteres.').max(128),
});

export type ProcessorUserDto = {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly status: string;
  readonly organizationName: string;
  readonly lastLoginAt: string | null;
};

export async function listProcessorUsers(session: Session): Promise<readonly ProcessorUserDto[]> {
  assertAuthorized(session, 'processor:user:manage');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Gestão de usuários Processador exclusiva do SUPORTE.');
  }

  return executeTenantTransaction(session, 'processor:user:manage', async (tx) => {
    const users = await tx.user.findMany({
      where: { role: 'PROCESSADOR', deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, fullName: true, email: true, status: true, lastLoginAt: true, organization: { select: { name: true } } },
    });
    return users.map((entry) => ({
      id: entry.id,
      fullName: entry.fullName,
      email: entry.email,
      status: entry.status,
      organizationName: entry.organization.name,
      lastLoginAt: entry.lastLoginAt ? entry.lastLoginAt.toISOString() : null,
    }));
  });
}

export async function createProcessorUser(session: Session, rawInput: unknown): Promise<ProcessorUserDto> {
  assertAuthorized(session, 'processor:user:manage');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Cadastro de usuário Processador exclusivo do SUPORTE.');
  }

  const parsed = createProcessorUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cadastrar Processador.', parsed.error.flatten().fieldErrors);
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const passwordHash = await createPasswordHash(parsed.data.password);

  try {
    return await executeTenantTransaction(session, 'processor:user:manage', async (tx) => {
      const existingOrg = await tx.organization.findFirst({
        where: { kind: 'PARCEIRA', name: parsed.data.organizationName, deletedAt: null },
        select: { id: true, name: true },
      });
      const org = existingOrg ?? await tx.organization.create({
        data: { name: parsed.data.organizationName, kind: 'PARCEIRA', usesAsaas: false, commissionPercent: 0, createdBy: session.userId, updatedBy: session.userId },
        select: { id: true, name: true },
      });

      const created = await tx.user.create({
        data: { organizationId: org.id, email: normalizedEmail, fullName: parsed.data.fullName, passwordHash, role: 'PROCESSADOR', status: 'ACTIVE', createdBy: session.userId, updatedBy: session.userId },
        select: { id: true, fullName: true, email: true, status: true },
      });

      await recordAudit(tx, session.userId, org.id, {
        action: 'CREATE_PROCESSOR_USER',
        entityType: 'User',
        entityId: created.id,
        after: { role: 'PROCESSADOR', organizationId: org.id, organizationName: org.name },
      });

      return { id: created.id, fullName: created.fullName, email: created.email, status: created.status, organizationName: org.name, lastLoginAt: null };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError('Já existe um usuário cadastrado com este e-mail.');
    }
    throw error;
  }
}
