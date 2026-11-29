import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { generateClosingReportInputSchema } from '@/modules/billing/types';
import { buildLicenseLines } from './closing-report-lines-service';
import { buildFeeLines } from './closing-report-fee-lines-service';

/** Fechamento mensal para o SUPORTE (D-16): retrato das licenças LIGADAS. */
export async function generateClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = generateClosingReportInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para fechamento.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const existing = await tx.closingReport.findFirst({
      where: { organizationId: session.organizationId, period: input.period },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError(`Já existe fechamento para o período ${input.period}.`);
    }

    const organization = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { managerId: true },
    });
    const now = new Date();
    const licenseLines = await buildLicenseLines(tx, session.organizationId, now);
    const feeLines = await buildFeeLines(tx, session.organizationId);

    const lines = [...licenseLines, ...feeLines];
    const total = sumAmounts(lines.map((line) => line.amount));

    const report = await tx.closingReport.create({
      data: {
        organizationId: session.organizationId,
        managerId: organization?.managerId ?? null,
        period: input.period,
        totalAmount: total,
        status: 'GERADO',
        lines: { create: lines },
      },
      include: { lines: true },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'GENERATE_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      after: {
        period: input.period,
        total,
        licenseLines: licenseLines.length,
        feeLines: feeLines.length,
      },
    });

    return report;
  });
}
