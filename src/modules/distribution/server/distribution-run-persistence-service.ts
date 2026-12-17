import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { recordAudit } from '@/server/audit';
import type { Draft } from './distribution-apuration-types';
import { initialInvoiceStatus } from '@/modules/distribution/domain/distribution-line-invoice-rules';

/** Persiste um lote por produto, com linhas e auditoria before/after. */
export async function persistRuns(
  tx: TenantTransaction,
  session: Session,
  drafts: readonly Draft[],
  period: string,
  feeExcludedAmount: number,
) {
  const created: string[] = [];
  let baseTotal = 0;
  let licenseTotal = 0;

  for (const { seed, computed } of drafts) {
    const run = await tx.distributionRun.create({
      data: {
        period,
        productId: seed.productId,
        productName: seed.name,
        productCode: seed.code,
        baseAmount: computed.baseAmount,
        licenseCount: computed.licenseCount,
        reportCount: computed.reportCount,
        feeExcludedAmount,
        status: 'PREVISTO',
        lines: {
          create: computed.lines.map((line) => ({
            actor: line.actor,
            role: line.role,
            actorOrgId: line.actorOrgId,
            actorCompanyId: line.actorCompanyId,
            sharePercent: line.sharePercent,
            baseAmount: line.baseAmount,
            amount: line.amount,
            status: 'PREVISTO',
            invoiceStatus: initialInvoiceStatus(line.actor),
            description: line.description,
          })),
        },
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'GENERATE_DISTRIBUTION_RUN',
      entityType: 'DistributionRun',
      entityId: run.id,
      before: null,
      after: {
        period,
        productCode: seed.code,
        baseAmount: computed.baseAmount,
        licenseCount: computed.licenseCount,
        feeExcludedAmount,
        lineCount: computed.lines.length,
        status: 'PREVISTO',
      },
    });

    created.push(`${seed.code} R$ ${computed.baseAmount.toFixed(2)}`);
    baseTotal = Math.round((baseTotal + computed.baseAmount) * 100) / 100;
    licenseTotal += computed.licenseCount;
  }

  return { created, baseTotal, licenseTotal };
}
