import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { UserRole } from '@prisma/client';
import { getSupportCreatableRoles } from '@/modules/hierarchy/domain/support-user-role-rules';

export type SupportManagedUserInput = {
  readonly fullName: string;
  readonly email: string;
  readonly document: string;
  readonly role: UserRole;
  readonly organizationId: string;
  readonly password: string;
  readonly documentHash: string;
  readonly documentEncrypted: string;
  readonly passwordHash: string;
};

export async function persistSupportManagedUser(
  tx: TenantTransaction,
  session: Session,
  input: SupportManagedUserInput,
) {
  const organization = await tx.organization.findUnique({
    where: { id: input.organizationId },
    select: {
      id: true,
      name: true,
      kind: true,
      managerId: true,
      deletedAt: true,
      users: {
        where: { status: 'ACTIVE', deletedAt: null },
        select: { role: true },
      },
      manager: {
        select: {
          users: {
            where: { role: 'GESTOR', status: 'ACTIVE', deletedAt: null },
            select: { id: true },
          },
        },
      },
    },
  });
  if (!organization || organization.deletedAt !== null) {
    throw new ValidationError('Selecione uma organização ativa.');
  }
  const allowedRoles = getSupportCreatableRoles({
    kind: organization.kind,
    managerId: organization.managerId,
    activeUserRoles: organization.users.map((user) => user.role),
    managerHasActiveGestor: (organization.manager?.users.length ?? 0) > 0,
  });
  if (!allowedRoles.includes(input.role)) {
    throw new ValidationError('O perfil selecionado não é compatível com a organização.');
  }

  const [existingEmail, existingDocument] = await Promise.all([
    tx.user.findFirst({ where: { email: input.email, deletedAt: null }, select: { id: true } }),
    tx.user.findFirst({ where: { documentHash: input.documentHash, deletedAt: null }, select: { id: true } }),
  ]);
  if (existingEmail) throw new ConflictError('E-mail já cadastrado.');
  if (existingDocument) throw new ConflictError('CPF já cadastrado.');

  const user = await tx.user.create({
    data: {
      organizationId: organization.id,
      email: input.email,
      fullName: input.fullName,
      documentEncrypted: input.documentEncrypted,
      documentHash: input.documentHash,
      passwordHash: input.passwordHash,
      role: input.role,
      status: 'ACTIVE',
      mfaEnabled: false,
      createdBy: session.userId,
      updatedBy: session.userId,
    },
    select: { id: true, fullName: true, email: true, role: true },
  });
  await recordAudit(tx, session.userId, organization.id, {
    action: 'CREATE_SUPPORT_MANAGED_USER',
    entityType: 'User',
    entityId: user.id,
    after: { role: user.role, organizationId: organization.id },
  });
  return { ...user, organizationName: organization.name };
}
