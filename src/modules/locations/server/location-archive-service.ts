import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';

export async function archiveInstallationLocation(session: Session, locationId: string) {
  assertAuthorized(session, 'location:manage');
  if (session.scope !== 'INTEGRADOR' && session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso não permitido para gestão de locais.');
  }
  return executeTenantTransaction(session, 'location:manage', async (tx) => {
    const location = await tx.installationLocation.findFirst({
      where: { id: locationId, deletedAt: null },
      select: { id: true, organizationId: true, name: true },
    });
    if (!location) throw new NotFoundError('Local de instalação não encontrado.');
    const now = new Date();
    await tx.installationLocation.update({
      where: { id: location.id },
      data: { deletedAt: now, updatedBy: session.userId },
    });
    await recordAudit(tx, session.userId, location.organizationId, {
      action: 'ARCHIVE_INSTALLATION_LOCATION',
      entityType: 'InstallationLocation',
      entityId: location.id,
      after: { deletedAt: now },
    });
    return { id: location.id, archived: true };
  });
}
