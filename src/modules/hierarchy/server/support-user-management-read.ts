import { decryptField } from '@/lib/encrypt';
import { maskCpf } from '@/lib/mask';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session, UserRole } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { getSupportCreatableRoles } from '@/modules/hierarchy/domain/support-user-role-rules';

export type SupportUserDto = {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly document: string;
  readonly role: UserRole;
  readonly status: string;
  readonly organizationName: string;
  readonly createdAt: string;
};

export type SupportUserOrganizationDto = {
  readonly id: string;
  readonly name: string;
  readonly roles: readonly UserRole[];
};

export type SupportUserManagementDto = {
  readonly users: readonly SupportUserDto[];
  readonly organizations: readonly SupportUserOrganizationDto[];
};

export async function getSupportUserManagement(
  session: Session,
): Promise<SupportUserManagementDto> {
  assertAuthorized(session, 'user:manage');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Gestão global de usuários exclusiva do SUPORTE.');
  }

  return executeTenantTransaction(session, 'user:manage', async (tx) => {
    const [users, organizations] = await Promise.all([
      tx.user.findMany({
        where: { deletedAt: null },
        orderBy: { fullName: 'asc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          documentEncrypted: true,
          role: true,
          status: true,
          createdAt: true,
          organization: { select: { name: true } },
        },
      }),
      tx.organization.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          kind: true,
          managerId: true,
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
      }),
    ]);

    return {
      users: users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        document: user.documentEncrypted ? maskCpf(decryptField(user.documentEncrypted)) : '',
        role: user.role,
        status: user.status,
        organizationName: user.organization.name,
        createdAt: user.createdAt.toISOString(),
      })),
      organizations: organizations.map((organization) => ({
        id: organization.id,
        name: organization.name,
        roles: getSupportCreatableRoles({
          kind: organization.kind,
          managerId: organization.managerId,
          activeUserRoles: organization.users.map((user) => user.role),
          managerHasActiveGestor: (organization.manager?.users.length ?? 0) > 0,
        }),
      })),
    };
  });
}
