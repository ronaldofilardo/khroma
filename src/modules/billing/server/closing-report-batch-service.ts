import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { generateClosingReport } from './closing-report-generation-service';

const generateAllInputSchema = z.object({
  period: z.string().trim().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Período inválido: use AAAA-MM.'),
  settlementDay: z.coerce.number().int().min(1).max(31).optional(),
  integratorOrganizationId: z.string().uuid('ID do integrador inválido.').optional(),
});

/** Gera o fechamento dos integradores elegíveis do período. Falhas individuais não param o lote. */
export async function generateAllClosingReports(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:generate');
  assertSupportScope(session);

  const parsed = generateAllInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Período inválido para fechamento.', parsed.error.flatten().fieldErrors);
  }

  const integrators = await executeTenantTransaction(session, 'closing:generate', (tx) =>
    tx.organization.findMany({
      where: {
        kind: 'PARCEIRA',
        deletedAt: null,
        users: { some: { role: 'INTEGRADOR', deletedAt: null } },
        ...(parsed.data.settlementDay !== undefined ? { settlementDay: parsed.data.settlementDay } : {}),
        ...(parsed.data.integratorOrganizationId ? { id: parsed.data.integratorOrganizationId } : {}),
      },
      select: { id: true, name: true },
    }),
  );

  const generated: string[] = [];
  const skipped: { integratorId: string; name: string; reason: string }[] = [];
  const unsyncedIntegratorIds: string[] = [];
  const batchStartedAt = Date.now();
  const globalSyncBudgetMs = 8000;
  for (const integrator of integrators) {
    const remainingSyncMs = globalSyncBudgetMs - (Date.now() - batchStartedAt);
    const shouldSync = remainingSyncMs > 500;
    try {
      await generateClosingReport(
        session,
        { period: parsed.data.period, integratorOrganizationId: integrator.id },
        shouldSync
          ? { syncBudgetMs: Math.min(2500, remainingSyncMs) }
          : { skipAsaasSync: true },
      );
      generated.push(integrator.id);
      if (!shouldSync) unsyncedIntegratorIds.push(integrator.id);
    } catch (error) {
      if (!(error instanceof ConflictError) && !(error instanceof ValidationError)) throw error;
      skipped.push({ integratorId: integrator.id, name: integrator.name, reason: error.message });
    }
  }
  return { generated, skipped, unsyncedIntegratorIds };
}
