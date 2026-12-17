import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { generateClosingReportInputSchema } from '@/modules/billing/types';
import { computeCutoffDate, getRegenerationError } from '@/modules/billing/domain/closing-cycle-rules';
import { findCurrentDeadlineConfig } from '@/modules/billing/domain/closing-deadline-rules';
import { buildLicenseLines } from './closing-report-lines-service';
import { buildFeeLines } from './closing-report-fee-lines-service';
import { buildFirstLicenseInfoLines } from './closing-report-first-license-lines';

/** Fechamento de um integrador, gerado pelo SUPORTE. Cada geração vira uma nova versão. */
export async function generateClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:generate');
  assertSupportScope(session);

  const parsed = generateClosingReportInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para fechamento.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  const integratorId = input.integratorOrganizationId;

  return executeTenantTransaction(session, 'closing:generate', async (tx) => {
    const now = new Date();
    const latest = await tx.closingReport.findFirst({
      where: { organizationId: integratorId, period: input.period },
      orderBy: { version: 'desc' },
      select: { id: true, version: true, status: true, cutoffDate: true },
    });
    const openDisputes =
      latest === null
        ? 0
        : await tx.closingReportDispute.count({ where: { reportId: latest.id, status: 'ABERTA' } });
    const regenerationError = getRegenerationError({ latest, openDisputes, now });
    if (regenerationError !== null) throw new ConflictError(regenerationError);

    const deadlines = await tx.supportDeadlineConfig.findMany({
      select: {
        id: true,
        version: true,
        contestationDays: true,
        minDaysBeforeDue: true,
        validFrom: true,
        validTo: true,
      },
    });
    const deadline = findCurrentDeadlineConfig(deadlines, now);
    if (deadline === null) {
      throw new ValidationError('Prazos de fechamento ainda não configurados pelo SUPORTE.');
    }

    const organization = await tx.organization.findUnique({
      where: { id: integratorId },
      select: { managerId: true },
    });
    const firstLicenseLines = await buildFirstLicenseInfoLines(tx, integratorId, input.period);
    const licenseLines = await buildLicenseLines(tx, integratorId, now, input.period);
    const feeLines = await buildFeeLines(tx, integratorId, input.period);
    const lines = [...firstLicenseLines, ...licenseLines, ...feeLines];
    const billableLines = lines.filter((line) => line.informational !== true);
    const total = sumAmounts(billableLines.map((line) => line.amount));
    const version = (latest?.version ?? 0) + 1;

    const report = await tx.closingReport.create({
      data: {
        organizationId: integratorId,
        managerId: organization?.managerId ?? null,
        period: input.period,
        totalAmount: total,
        status: 'GERADO',
        version,
        generatedAt: now,
        cutoffDate: computeCutoffDate(now, deadline.contestationDays),
        lines: { create: lines },
      },
      include: { lines: true },
    });

    if (latest !== null) {
      await tx.closingReport.update({
        where: { id: latest.id },
        data: { status: 'SUBSTITUIDO', supersededById: report.id },
      });
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'GENERATE_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      after: {
        integratorOrganizationId: integratorId,
        period: input.period,
        version,
        total,
        licenseLines: licenseLines.length,
        firstLicenseInfoLines: firstLicenseLines.length,
        feeLines: feeLines.length,
      },
    });

    return report;
  });
}
