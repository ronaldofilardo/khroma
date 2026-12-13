import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { buildAcceptanceReportRows } from '@/modules/compliance/domain/acceptance-rules';
import { listCurrentVersions } from '@/modules/compliance/server/acceptance-queries';

/** Relatório do SUPORTE: situação do aceite de cada gestor e integrador ativo. */
export async function listAcceptanceReport(session: Session) {
  assertAuthorized(session, 'compliance:manage');

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const current = await listCurrentVersions(tx);
    const users = await tx.user.findMany({
      where: { role: { in: ['GESTOR', 'INTEGRADOR'] }, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        organization: { select: { name: true } },
      },
      orderBy: { fullName: 'asc' },
    });
    const acceptances = await tx.acceptance.findMany({
      where: {
        userId: { in: users.map((user) => user.id) },
        versionId: { in: current.map((version) => version.id) },
      },
      select: { userId: true, versionId: true },
    });
    const reportUsers = users.map((user) => ({
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      organizationName: user.organization.name,
    }));
    return buildAcceptanceReportRows(reportUsers, current, acceptances);
  });
}
