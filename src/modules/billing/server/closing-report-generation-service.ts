import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { generateClosingReportInputSchema } from '@/modules/billing/types';
import { loadClosingGenerationContext } from './closing-report-generation-context';
import { buildLicenseLines } from './closing-report-lines-service';
import { buildFeeLines } from './closing-report-fee-lines-service';
import { buildFirstLicenseInfoLines } from './closing-report-first-license-lines';
import { syncIntegratorAsaasBatchForOrg } from './integrator-asaas-sync-service';
import { logger } from '@/lib/logger';

type GenerateClosingOptions = {
  readonly skipAsaasSync?: boolean;
  readonly syncBudgetMs?: number;
};

/** Fechamento de um integrador, gerado pelo SUPORTE. Cada geração vira uma nova versão. */
export async function generateClosingReport(
  session: Session,
  rawInput: unknown,
  options?: GenerateClosingOptions,
) {
  assertAuthorized(session, 'closing:generate');
  assertSupportScope(session);

  const parsed = generateClosingReportInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para fechamento.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const integratorId = input.integratorOrganizationId;

  if (!options?.skipAsaasSync) {
    try {
      await syncIntegratorAsaasBatchForOrg(integratorId, { budgetMs: options?.syncBudgetMs ?? 3000 });
    } catch (error) {
      logger.warn('closing_pre_sync_asaas_failed', {
        integratorId,
        period: input.period,
        reason: error instanceof Error ? error.message : 'sync_error',
      });
    }
  }

  return executeTenantTransaction(session, 'closing:generate', async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`closing-gen:${integratorId}:${input.period}`}))`;
    }
    const now = new Date();
    const ctx = await loadClosingGenerationContext(tx, integratorId, input.period, now);

    const firstLicenseLines = await buildFirstLicenseInfoLines(tx, integratorId, input.period);
    const licenseLines = await buildLicenseLines(tx, integratorId, now, input.period);
    const feeLines = await buildFeeLines(tx, integratorId, input.period, ctx.latestId ?? undefined);
    const lines = [...firstLicenseLines, ...licenseLines, ...feeLines];
    const billableLines = lines.filter((line) => line.informational !== true);
    const total = sumAmounts(billableLines.map((line) => line.amount));

    const report = await tx.closingReport.create({
      data: {
        organizationId: integratorId,
        managerId: ctx.managerId,
        period: input.period,
        totalAmount: total,
        status: 'GERADO',
        version: ctx.version,
        generatedAt: now,
        cutoffDate: ctx.cutoffDate,
        lines: { create: lines },
      },
      include: { lines: true },
    });

    if (ctx.latestId !== null) {
      if (typeof tx.closingReport.updateMany === 'function') {
        await tx.closingReport.updateMany({
          where: { id: ctx.latestId, status: { in: ['GERADO', 'AGUARDANDO_RESOLUCAO'] } },
          data: { status: 'SUBSTITUIDO', supersededById: report.id },
        });
      } else {
        await tx.closingReport.update({
          where: { id: ctx.latestId },
          data: { status: 'SUBSTITUIDO', supersededById: report.id },
        });
      }
    }

    await recordAudit(tx, session.userId, integratorId, {
      action: 'GENERATE_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      after: {
        integratorOrganizationId: integratorId,
        period: input.period,
        version: ctx.version,
        total,
        licenseLines: licenseLines.length,
        firstLicenseInfoLines: firstLicenseLines.length,
        feeLines: feeLines.length,
      },
    });

    return report;
  });
}
