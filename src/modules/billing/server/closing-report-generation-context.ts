import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ValidationError } from '@/server/errors';
import { computeCutoffDate, getRegenerationError } from '@/modules/billing/domain/closing-cycle-rules';
import { findCurrentDeadlineConfig } from '@/modules/billing/domain/closing-deadline-rules';

export interface ClosingGenerationContext {
  readonly latestId: string | null;
  readonly version: number;
  readonly cutoffDate: Date;
  readonly managerId: string | null;
}

/** Valida versão anterior, prazos vigentes e dia de acerto do integrador antes de gerar fechamento. */
export async function loadClosingGenerationContext(
  tx: TenantTransaction,
  integratorId: string,
  period: string,
  now: Date,
): Promise<ClosingGenerationContext> {
  const latest = await tx.closingReport.findFirst({
    where: { organizationId: integratorId, period },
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
    select: { managerId: true, settlementDay: true },
  });
  if (organization?.settlementDay == null) {
    throw new ValidationError(
      'Integrador sem data de acerto cadastrada. Cadastre antes de gerar o fechamento.',
    );
  }

  return {
    latestId: latest?.id ?? null,
    version: (latest?.version ?? 0) + 1,
    cutoffDate: latest?.cutoffDate ?? computeCutoffDate(now, deadline.contestationDays),
    managerId: organization.managerId ?? null,
  };
}
