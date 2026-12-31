import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';

export async function assertDistributorGestorOrSupport(
  tx: TenantTransaction,
  session: Session,
): Promise<void> {
  if (session.role === 'SUPORTE') return;
  if (session.role !== 'GESTOR') {
    throw new ForbiddenError('Acesso restrito a gestores distribuidores ou suporte.');
  }
  const org = await tx.organization.findUnique({
    where: { id: session.organizationId },
    select: { isDistributor: true },
  });
  if (!org?.isDistributor) {
    throw new ForbiddenError('Operação exclusiva para gestores distribuidores.');
  }
}
