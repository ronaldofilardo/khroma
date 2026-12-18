import type { TenantTransaction } from '@/server/tenant-transaction';
import { releaseBlocks } from '@/modules/billing/server/access-block-service';

/**
 * Libera o bloqueio INTEGRADOR somente se não houver outro fechamento ou
 * cobrança complementar ainda VENCIDO para a mesma organização (G11).
 */
export async function releaseIntegratorBlocksIfCurrent(
  tx: TenantTransaction,
  organizationId: string,
  reason: string,
): Promise<number> {
  const overdueReports =
    typeof tx.closingReport?.count === 'function'
      ? ((await tx.closingReport.count({ where: { organizationId, status: 'VENCIDO' } })) ?? 0)
      : 0;
  const overdueComplements =
    typeof tx.closingComplementCharge?.count === 'function'
      ? ((await tx.closingComplementCharge.count({ where: { organizationId, status: 'VENCIDO' } })) ?? 0)
      : 0;

  if (overdueReports + overdueComplements > 0) return 0;

  return releaseBlocks(tx, organizationId, {
    scope: 'INTEGRADOR',
    consumerAccountId: null,
    reason,
  });
}
