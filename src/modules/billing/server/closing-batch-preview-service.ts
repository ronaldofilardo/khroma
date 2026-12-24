import { z } from 'zod';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import {
  classifyIntegrator,
  type ClosingBatchPreview,
  type PreviewBatchEntry,
} from './closing-batch-preview-mapper';

export type { ClosingBatchPreview, PreviewBatchEntry };

const previewSchema = z.object({
  period: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Período inválido: use AAAA-MM.'),
  settlementDay: z.coerce.number().int().min(1).max(31).optional(),
  integratorOrganizationId: z.string().uuid('ID do integrador inválido.').optional(),
});

const MAX_PREVIEW_INTEGRATORS = 500;

export type ClosingBatchPreviewInput = z.infer<typeof previewSchema>;

export async function queryClosingBatchPreviewTx(
  tx: TenantTransaction,
  input: ClosingBatchPreviewInput,
): Promise<ClosingBatchPreview> {
  const now = new Date();
  const whereIntegrators = {
    kind: 'PARCEIRA' as const,
    deletedAt: null,
    users: { some: { role: 'INTEGRADOR' as const, deletedAt: null } },
    ...(input.settlementDay !== undefined ? { settlementDay: input.settlementDay } : {}),
    ...(input.integratorOrganizationId ? { id: input.integratorOrganizationId } : {}),
  };
  const [integrators, totalIntegrators] = await Promise.all([
    tx.organization.findMany({
      where: whereIntegrators,
      select: { id: true, name: true, settlementDay: true },
      orderBy: { name: 'asc' },
      take: MAX_PREVIEW_INTEGRATORS,
    }),
    typeof tx.organization.count === 'function'
      ? tx.organization.count({ where: whereIntegrators })
      : Promise.resolve(0),
  ]);

  const integratorIds = integrators.map((org) => org.id);
  const reports = integratorIds.length
    ? await tx.closingReport.findMany({
        where: { organizationId: { in: integratorIds }, period: input.period },
        orderBy: { version: 'desc' },
        select: { id: true, organizationId: true, version: true, status: true, cutoffDate: true },
      })
    : [];

  const latestByOrg = new Map<string, (typeof reports)[number]>();
  for (const report of reports) {
    if (!latestByOrg.has(report.organizationId)) latestByOrg.set(report.organizationId, report);
  }

  const latestIds = Array.from(latestByOrg.values()).map((rep) => rep.id);
  const openGroups = latestIds.length
    ? await tx.closingReportDispute.groupBy({
        by: ['reportId'],
        where: { reportId: { in: latestIds }, status: 'ABERTA' },
        _count: { _all: true },
      })
    : [];
  const openByReport = new Map(openGroups.map((row) => [row.reportId, row._count._all]));

  const entries = integrators.map((org) => {
    const latest = latestByOrg.get(org.id) ?? null;
    const openDisputes = latest ? (openByReport.get(latest.id) ?? 0) : 0;
    return classifyIntegrator(org, latest, openDisputes, now);
  });

  const effectiveTotal = totalIntegrators > 0 ? totalIntegrators : integrators.length;
  return {
    eligible: entries.filter((entry) => entry.reason === null),
    blocked: entries.filter((entry) => entry.reason !== null),
    totalIntegrators: effectiveTotal,
    truncated: effectiveTotal > MAX_PREVIEW_INTEGRATORS,
  };
}

/** Pré-visualização read-only de elegíveis e bloqueados antes da geração de fechamentos. */
export async function previewClosingBatch(session: Session, rawInput: unknown): Promise<ClosingBatchPreview> {
  assertAuthorized(session, 'closing:generate');
  assertSupportScope(session);

  const parsed = previewSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Parâmetros inválidos para pré-visualização.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:generate', (tx) =>
    queryClosingBatchPreviewTx(tx, parsed.data),
  );
}
