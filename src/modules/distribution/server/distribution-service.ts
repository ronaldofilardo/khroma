import type { Session } from '@/server/session';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { getUsableParticipations } from '@/modules/catalog/domain/catalog-rules';
import {
  closesWithBase,
  computeDistribution,
  getTransitionError,
  type DistributionActor,
  type DistributionComputation,
  type ParticipationRule,
} from '@/modules/distribution/domain/distribution-rules';
import {
  distributionRunIdInputSchema,
  generateDistributionInputSchema,
} from '@/modules/distribution/types';

/**
 * Apuração e distribuição de receitas (Sprint I, §6.7, D-22 a D-24).
 *
 * - Base: licenças (linhas LICENSE) dos relatórios de fechamento QUITADO do
 *   período. As linhas FEE de R$ 2,00 ficam fora da base (D-24).
 * - Participações aprovadas e vigentes do produto; a apuração só roda quando
 *   elas fecham 100% da base (validação escolhida pelo SUPORTE).
 * - GESTOR recebe sobre a base da sua carteira (`managerId` do relatório);
 *   base sem carteira vai para o SUPORTE (custódia, D-04).
 * - Q-12: o SUPORTE gera o lote (PREVISTO), marca PAGO na transferência e
 *   concilia depois (CONCILIADO). Toda transição é auditada before/after.
 * - Extrato do GESTOR: só as linhas cujo `actor_org_id` é a sua organização
 *   (RLS + escopo), nunca a base dos outros.
 */

type RunStatus = 'PREVISTO' | 'PAGO' | 'CONCILIADO';

function assertSupportScope(session: Session): void {
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Operação exclusiva do SUPORTE.');
  }
}

function toNumber(value: { toString(): string }): number {
  return Number(String(value));
}

/** Janela [início, fim) do período AAAA-MM. */
function periodBounds(period: string): { start: Date; end: Date } {
  const [yearPart, monthPart] = period.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) };
}

/** Contribuição acumulada por relatório (mutável durante a leitura). */
type MutableContribution = {
  reportId: string;
  organizationId: string;
  managerId: string | null;
  managerName: string | null;
  licenseCount: number;
  amount: number;
};

type ProductSeed = {
  productId: string;
  code: string;
  name: string;
  contributions: MutableContribution[];
  rules: ParticipationRule[];
};

/** Linhas de um relatório de fechamento, no formato que a apuração lê. */
type ReportSnapshot = {
  readonly id: string;
  readonly organizationId: string;
  readonly managerId: string | null;
  readonly lines: readonly {
    readonly type: 'LICENSE' | 'FEE';
    readonly productId: string | null;
    readonly quantity: number;
    readonly amount: { toString(): string };
  }[];
};

type ParticipationRow = {
  readonly productId: string;
  readonly actor: DistributionActor;
  readonly role: string;
  readonly sharePercent: { toString(): string };
  readonly status: 'RASCUNHO' | 'APROVADA';
  readonly validFrom: Date;
  readonly validTo: Date | null;
};

type CompanyLinkRow = {
  readonly productId: string;
  readonly companyId: string;
  readonly validFrom: Date;
  readonly validTo: Date | null;
  readonly company: { readonly name: string };
};

type ProductRow = { readonly id: string; readonly code: string; readonly name: string };

type Draft = { readonly seed: ProductSeed; readonly computed: DistributionComputation };

async function managerNameOf(tx: TenantTransaction, managerId: string | null): Promise<string | null> {
  if (managerId === null) return null;
  const manager = await tx.organization.findUnique({
    where: { id: managerId },
    select: { name: true },
  });
  return manager?.name ?? 'Gestor';
}

/**
 * Agrega as linhas de licença dos relatórios quitados por produto. Cada
 * relatório vira uma contribuição por produto (a carteira vem do `managerId`);
 * as linhas FEE ficam fora da base e são só somadas para exibição (D-24).
 */
async function collectSeeds(
  tx: TenantTransaction,
  reports: readonly ReportSnapshot[],
): Promise<{ seeds: Map<string, ProductSeed>; feeExcludedAmount: number }> {
  const seeds = new Map<string, ProductSeed>();
  let feeExcludedAmount = 0;

  for (const report of reports) {
    const managerName = await managerNameOf(tx, report.managerId);
    for (const line of report.lines) {
      if (line.type === 'FEE') {
        feeExcludedAmount = Math.round((feeExcludedAmount + toNumber(line.amount)) * 100) / 100;
        continue;
      }
      if (line.productId === null) continue;

      const seed =
        seeds.get(line.productId) ??
        { productId: line.productId, code: '', name: '', contributions: [], rules: [] };
      const amount = toNumber(line.amount);
      const accumulated = seed.contributions.find((entry) => entry.reportId === report.id);
      if (accumulated !== undefined) {
        accumulated.amount = Math.round((accumulated.amount + amount) * 100) / 100;
        accumulated.licenseCount += line.quantity;
      } else {
        seed.contributions.push({
          reportId: report.id,
          organizationId: report.organizationId,
          managerId: report.managerId,
          managerName,
          licenseCount: line.quantity,
          amount,
        });
      }
      seeds.set(line.productId, seed);
    }
  }

  return { seeds, feeExcludedAmount };
}

async function loadProductCatalog(tx: TenantTransaction, productIds: string[]) {
  const [products, participations, companyLinks] = await Promise.all([
    tx.product.findMany({
      where: { id: { in: productIds }, deletedAt: null },
      select: { id: true, code: true, name: true },
    }),
    tx.productParticipation.findMany({
      where: { productId: { in: productIds }, status: 'APROVADA' },
      select: {
        productId: true,
        actor: true,
        role: true,
        sharePercent: true,
        status: true,
        validFrom: true,
        validTo: true,
      },
    }),
    tx.productCompanyLink.findMany({
      where: { productId: { in: productIds } },
      select: {
        productId: true,
        companyId: true,
        validFrom: true,
        validTo: true,
        company: { select: { name: true } },
      },
    }),
  ]);
  return { products, participations, companyLinks };
}

/** Vínculo produto x SPE vigente no último instante do período. */
function resolveCurrentLink(links: readonly CompanyLinkRow[], productId: string, at: Date) {
  return links
    .filter((link) => link.productId === productId)
    .filter((link) => link.validFrom <= at && (link.validTo === null || link.validTo > at))
    .sort((left, right) => right.validFrom.getTime() - left.validFrom.getTime())[0];
}

function buildRules(
  usable: readonly ParticipationRow[],
  currentLink: CompanyLinkRow | undefined,
  companyNames: ReadonlyMap<string, string>,
): ParticipationRule[] {
  return usable.map((rule): ParticipationRule => {
    const isSpe = rule.actor === 'SPE';
    return {
      actor: rule.actor,
      role: rule.role,
      sharePercent: toNumber(rule.sharePercent),
      companyId: isSpe ? currentLink?.companyId ?? null : null,
      label: isSpe ? (companyNames.get(currentLink?.companyId ?? '') ?? 'SPE') : undefined,
    };
  });
}

/**
 * Monta os rascunhos de lote por produto. Tudo ou nada: qualquer problema de
 * cadastro entra em `failures` e a apuração do período inteiro é recusada.
 */
function buildDrafts(input: {
  readonly period: string;
  readonly seeds: Map<string, ProductSeed>;
  readonly products: readonly ProductRow[];
  readonly participations: readonly ParticipationRow[];
  readonly companyLinks: readonly CompanyLinkRow[];
}): { drafts: Draft[]; failures: string[] } {
  const catalog = new Map(input.products.map((product) => [product.id, product]));
  const companyNames = new Map(input.companyLinks.map((link) => [link.companyId, link.company.name]));
  const at = new Date(periodBounds(input.period).end.getTime() - 1);

  const drafts: Draft[] = [];
  const failures: string[] = [];

  for (const [productId, seed] of input.seeds) {
    const product = catalog.get(productId);
    if (product === undefined) {
      failures.push(`Produto ${productId}: vínculo inexistente no catálogo.`);
      continue;
    }
    seed.code = product.code;
    seed.name = product.name;

    const usable = getUsableParticipations(
      input.participations.filter((rule) => rule.productId === productId),
      at,
    );
    const currentLink = resolveCurrentLink(input.companyLinks, productId, at);
    if (usable.some((rule) => rule.actor === 'SPE') && currentLink === undefined) {
      failures.push(`${product.code} — participação de SPE sem empresa vinculada ao produto na data do período.`);
      continue;
    }

    seed.rules = buildRules(usable, currentLink, companyNames);

    const computed = computeDistribution({
      period: input.period,
      rules: seed.rules,
      contributions: seed.contributions,
    });
    if ('reason' in computed) {
      failures.push(`${product.code} — ${computed.reason}`);
      continue;
    }
    if (!closesWithBase(computed)) {
      failures.push(`${product.code} — a soma das linhas não fecha com a base apurada.`);
      continue;
    }
    drafts.push({ seed, computed });
  }

  return { drafts, failures };
}

/** Persiste um lote por produto, com linhas e auditoria before/after. */
async function persistRuns(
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

async function assertNoRunForPeriod(tx: TenantTransaction, period: string): Promise<void> {
  const existing = await tx.distributionRun.findMany({
    where: { period },
    select: { productName: true },
  });
  if (existing.length === 0) return;
  const names = existing.map((run) => run.productName).join(', ');
  throw new ConflictError(`Já existe lote de distribuição para o período ${period} (${names}).`);
}

async function loadQuitadoReports(tx: TenantTransaction, period: string): Promise<ReportSnapshot[]> {
  const reports = await tx.closingReport.findMany({
    where: { period, status: 'QUITADO' },
    select: { id: true, organizationId: true, managerId: true, lines: true },
  });
  if (reports.length > 0) return reports;
  const message = `Nenhum relatório de fechamento quitado no período ${period}. Quite o fechamento antes de apurar a distribuição.`;
  throw new ValidationError(message, { period: [message] });
}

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
    await assertNoRunForPeriod(tx, period);
    const reports = await loadQuitadoReports(tx, period);
    const { seeds, feeExcludedAmount } = await collectSeeds(tx, reports);
    if (seeds.size === 0) {
      const message = `O período ${period} não tem linhas de licença nos relatórios quitados: nada a apurar.`;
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

/** Q-12: transferência manual → PAGO (e todas as linhas junto). */
export async function markDistributionRunPaid(session: Session, rawInput: unknown) {
  return transitionRun(session, rawInput, 'PAGO');
}

/** Q-12: conciliação depois do pagamento → CONCILIADO. */
export async function reconcileDistributionRun(session: Session, rawInput: unknown) {
  return transitionRun(session, rawInput, 'CONCILIADO');
}

async function transitionRun(session: Session, rawInput: unknown, target: RunStatus) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = distributionRunIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos do lote.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    const run = await tx.distributionRun.findUnique({
      where: { id: parsed.data.runId },
      include: { lines: { select: { id: true, status: true, amount: true } } },
    });
    if (run === null) throw new NotFoundError('Lote de distribuição não encontrado.');

    const from = run.status as RunStatus;
    const error = getTransitionError(from, target);
    if (error !== null) throw new ConflictError(error);

    const now = new Date();
    const updated = await tx.distributionRun.update({
      where: { id: run.id },
      data: {
        status: target,
        paidAt: target === 'PAGO' ? now : run.paidAt,
        reconciledAt: target === 'CONCILIADO' ? now : run.reconciledAt,
      },
    });
    await tx.distributionLine.updateMany({
      where: { runId: run.id, status: from },
      data: { status: target },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: target === 'PAGO' ? 'MARK_DISTRIBUTION_PAID' : 'RECONCILE_DISTRIBUTION_RUN',
      entityType: 'DistributionRun',
      entityId: run.id,
      before: { status: from, paidAt: run.paidAt, reconciledAt: run.reconciledAt },
      after: {
        status: updated.status,
        paidAt: updated.paidAt,
        reconciledAt: updated.reconciledAt,
        period: run.period,
        productCode: run.productCode,
        baseAmount: toNumber(run.baseAmount),
        lineCount: run.lines.length,
      },
    });

    return { id: run.id, status: updated.status, period: run.period, productCode: run.productCode };
  });
}

/** Visão do SUPORTE: lotes, linhas e fechamentos do período para conciliar. */
export async function listDistributionPanel(session: Session) {
  assertAuthorized(session, 'distribution:read');
  assertSupportScope(session);

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const [runs, reports, organizations] = await Promise.all([
      tx.distributionRun.findMany({
        orderBy: [{ period: 'desc' }, { generatedAt: 'desc' }],
        include: { lines: { orderBy: [{ actor: 'asc' }, { amount: 'desc' }] } },
      }),
      tx.closingReport.findMany({
        orderBy: [{ period: 'desc' }, { generatedAt: 'desc' }],
        select: {
          id: true,
          organizationId: true,
          managerId: true,
          period: true,
          dueDate: true,
          totalAmount: true,
          status: true,
          generatedAt: true,
          paidAt: true,
          lines: { orderBy: [{ type: 'asc' }, { createdAt: 'asc' }] },
        },
      }),
      tx.organization.findMany({ select: { id: true, name: true } }),
    ]);

    const orgNames = Object.fromEntries(organizations.map((org) => [org.id, org.name]));
    return { runs, reports, orgNames };
  });
}

/** Extrato do GESTOR: apenas as linhas da sua carteira (RLS + escopo). */
export async function listManagerStatement(session: Session) {
  assertAuthorized(session, 'distribution:read');
  if (session.scope !== 'GESTOR') {
    throw new ForbiddenError('Acesso exclusivo do Gestor.');
  }

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const lines = await tx.distributionLine.findMany({
      where: { actorOrgId: session.organizationId },
      include: {
        run: {
          select: {
            id: true,
            period: true,
            productCode: true,
            productName: true,
            status: true,
            generatedAt: true,
            paidAt: true,
            reconciledAt: true,
          },
        },
      },
      orderBy: [{ run: { generatedAt: 'desc' } }, { amount: 'desc' }],
    });

    const totals = { PREVISTO: 0, PAGO: 0, CONCILIADO: 0 };
    for (const line of lines) {
      totals[line.status] = Math.round((totals[line.status] + toNumber(line.amount)) * 100) / 100;
    }

    return { lines, totals, total: Math.round((totals.PREVISTO + totals.PAGO + totals.CONCILIADO) * 100) / 100 };
  });
}
