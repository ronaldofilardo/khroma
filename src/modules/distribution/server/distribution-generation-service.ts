import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { generateDistributionInputSchema } from '@/modules/distribution/types';
import { assertSupportScope } from './distribution-scope-guard';
import {
  assertNoRunForPeriod,
  collectSeeds,
  loadQuitadoReports,
} from './distribution-seed-collection-service';
import { collectPaidActivationSeeds } from './distribution-activation-seeds';
import { collectPaidComodatoSeeds } from './distribution-comodato-seeds';
import { collectPaidComplementSeeds } from './distribution-complement-seeds';
import { buildDrafts, loadProductCatalog } from './distribution-draft-service';
import { periodBounds } from './distribution-apuration-types';
import { persistRuns } from './distribution-run-persistence-service';

/**
 * Gera os lotes do período: um por produto, com linhas por ator.
 * Tudo ou nada: se um produto não fechar, o período inteiro é recusado com o
 * motivo em pt-BR, para o SUPORTE corrigir o cadastro antes de apurar.
 */
export async function generateDistributionRun(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = generateDistributionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para apuração.', parsed.error.flatten().fieldErrors);
  }
  const period = parsed.data.period;

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`dist-gen:${period}`}))`;
    }
    await assertNoRunForPeriod(tx, period);
    const reports = await loadQuitadoReports(tx, period);
    const hasOpenDispute = reports.some((rep) =>
      (rep.disputes ?? []).some((dispute) => dispute.status === 'ABERTA'),
    );
    if (hasOpenDispute) {
      throw new ConflictError(
        `Existem contestações em aberto em fechamentos quitados do período ${period}. Resolva-as antes de apurar a distribuição.`,
      );
    }
    const periodAt = new Date(periodBounds(period).end.getTime() - 1);
    const reportSeeds = await collectSeeds(tx, reports, periodAt);
    const seeds = reportSeeds.seeds;
    const feeExcludedAmount = await collectPaidActivationSeeds(
      tx,
      period,
      seeds,
      reportSeeds.feeExcludedAmount,
    );
    await collectPaidComodatoSeeds(tx, period, seeds);
    await collectPaidComplementSeeds(tx, period, seeds, periodAt);
    if (seeds.size === 0) {
      const message = `Nenhum relatório de fechamento quitado ou 1ª licença paga no período ${period}.`;
      throw new ValidationError(message, { period: [message] });
    }

    const catalog = await loadProductCatalog(tx, [...seeds.keys()]);
    const { drafts, failures } = buildDrafts({ period, seeds, ...catalog });
    if (failures.length > 0) {
      const message = `Apuração recusada: ${failures.join(' | ')}`;
      throw new ValidationError(message, { period: [message] });
    }

    const { created, baseTotal, licenseTotal } = await persistRuns(
      tx,
      session,
      drafts,
      period,
      feeExcludedAmount,
    );

    return { period, runCount: created.length, baseTotal, licenseTotal, feeExcludedAmount, products: created };
  });
}
