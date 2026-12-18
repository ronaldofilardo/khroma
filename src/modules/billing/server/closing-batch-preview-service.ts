import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { getRegenerationError } from '@/modules/billing/domain/closing-cycle-rules';

const previewSchema = z.object({
  period: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Período inválido: use AAAA-MM.'),
  settlementDay: z.coerce.number().int().min(1).max(31).optional(),
  integratorOrganizationId: z.string().uuid('ID do integrador inválido.').optional(),
});

export interface PreviewBatchEntry {
  readonly integratorId: string;
  readonly name: string;
  readonly settlementDay: number | null;
  readonly currentVersion: number | null;
  readonly reason: string | null;
}

export interface ClosingBatchPreview {
  readonly eligible: readonly PreviewBatchEntry[];
  readonly blocked: readonly PreviewBatchEntry[];
}

function classifyIntegrator(
  org: { readonly id: string; readonly name: string; readonly settlementDay: number | null },
  latest: { readonly id: string; readonly version: number; readonly status: string; readonly cutoffDate: Date | null } | null,
  openDisputes: number,
  now: Date,
): PreviewBatchEntry {
  if (org.settlementDay === null) {
    return {
      integratorId: org.id,
      name: org.name,
      settlementDay: null,
      currentVersion: latest?.version ?? null,
      reason: 'Integrador sem dia de acerto cadastrado.',
    };
  }
  const reason = getRegenerationError({ latest, openDisputes, now });
  return {
    integratorId: org.id,
    name: org.name,
    settlementDay: org.settlementDay,
    currentVersion: latest?.version ?? null,
    reason,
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

  return executeTenantTransaction(session, 'closing:generate', async (tx) => {
    const now = new Date();
    const integrators = await tx.organization.findMany({
      where: {
        kind: 'PARCEIRA',
        deletedAt: null,
        users: { some: { role: 'INTEGRADOR', deletedAt: null } },
        ...(parsed.data.settlementDay !== undefined ? { settlementDay: parsed.data.settlementDay } : {}),
        ...(parsed.data.integratorOrganizationId ? { id: parsed.data.integratorOrganizationId } : {}),
      },
      select: { id: true, name: true, settlementDay: true },
      orderBy: { name: 'asc' },
    });

    const integratorIds = integrators.map((org) => org.id);
    const reports = integratorIds.length
      ? await tx.closingReport.findMany({
          where: { organizationId: { in: integratorIds }, period: parsed.data.period },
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

    return {
      eligible: entries.filter((entry) => entry.reason === null),
      blocked: entries.filter((entry) => entry.reason !== null),
    };
  });
}
