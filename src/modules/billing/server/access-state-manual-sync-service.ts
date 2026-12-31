import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { ensureAccessState } from '@/modules/billing/server/access-state';
import type { Session } from '@/server/session';

type ManualAccessStateSyncSummary = {
  readonly totalOrgs: number;
  readonly processed: number;
  readonly failed: number;
};

/**
 * Avalia vencimentos e bloqueios de acesso manualmente (SUPORTE).
 * Executa sequencialmente para respeitar `connection_limit=5` (R-40) e usa
 * `executeTenantTransaction` para leitura e auditoria autenticada (R-24).
 */
export async function runManualAccessStateSync(
  session: Session,
): Promise<ManualAccessStateSyncSummary> {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const orgIds = await executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const [chargeOrgs, reportOrgs, complementOrgs, comodatoOrgs] = await Promise.all([
      tx.charge.findMany({
        where: { deletedAt: null, status: { in: ['EMITIDA', 'VENCIDA'] } },
        select: { organizationId: true },
        distinct: ['organizationId'],
      }),
      tx.closingReport.findMany({
        where: { status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
        select: { organizationId: true },
        distinct: ['organizationId'],
      }),
      tx.closingComplementCharge.findMany({
        where: { status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
        select: { organizationId: true },
        distinct: ['organizationId'],
      }),
      typeof tx.comodatoInstallment?.findMany === 'function'
        ? tx.comodatoInstallment.findMany({
            where: { status: { in: ['EMITIDA', 'VENCIDA'] } },
            select: { organizationId: true },
            distinct: ['organizationId'],
          })
        : Promise.resolve([]),
    ]);

    return Array.from(
      new Set([
        ...chargeOrgs.map((row) => row.organizationId),
        ...reportOrgs.map((row) => row.organizationId),
        ...complementOrgs.map((row) => row.organizationId),
        ...comodatoOrgs.map((row) => row.organizationId),
      ]),
    );
  });

  let processed = 0;
  let failed = 0;
  for (const orgId of orgIds) {
    try {
      await ensureAccessState(orgId);
      processed += 1;
    } catch {
      failed += 1;
    }
  }

  await executeTenantTransaction(session, 'closing:emit', async (tx) => {
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MANUAL_SYNC_ACCESS_STATE',
      entityType: 'AccessState',
      entityId: session.organizationId,
      after: { totalOrgs: orgIds.length, processed, failed },
    });
  });

  return { totalOrgs: orgIds.length, processed, failed };
}
