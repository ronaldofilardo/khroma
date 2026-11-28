import { randomUUID } from 'node:crypto';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { toNumber } from '@/modules/billing/server/amount';
import { Prisma } from '@prisma/client';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-rules';
import {
  OPERATIONAL_FEE_AMOUNT,
  addDays,
  sumAmounts,
} from '@/modules/billing/domain/billing-rules';
import { generateClosingReportInputSchema, reportIdInputSchema } from '@/modules/billing/types';
import { filterEligibleLicenseItems } from '@/modules/billing/domain/eligible-license-items';

/**
 * Fechamento mensal para o SUPORTE (D-16): retrato das licenças LIGADAS
 * com preço vigente, mais uma linha de taxa por boleto Asaas pago.
 */

const REPORT_DUE_DAYS = 10; // Q-06 em aberto: provisório, parâmetro futuro do SUPORTE
// ---------------------------------------------------------------------------
// Fechamento mensal para o SUPORTE (D-16)
// ---------------------------------------------------------------------------

type ReportLineDraft = Prisma.ClosingReportLineCreateWithoutReportInput & {
  readonly amount: number;
};

/** Retrato do fechamento (D-16): uma linha por ativo LIGADO com preço vigente. */
async function buildLicenseLines(
  tx: TenantTransaction,
  organizationId: string,
  now: Date,
): Promise<ReportLineDraft[]> {
  const accounts = await tx.consumerAccount.findMany({
    where: { organizationId, deletedAt: null },
    orderBy: { name: 'asc' },
    include: {
      items: {
        where: {
          status: 'LIGADO',
          product: { is: { active: true, deletedAt: null } },
          OR: [
            { parentItemId: null },
            {
              parentItem: {
                is: {
                  status: 'LIGADO',
                  deletedAt: null,
                  product: { is: { active: true, deletedAt: null } },
                },
              },
            },
          ],
        },
        include: { product: { select: { code: true, active: true, licensePrices: true } } },
      },
    },
  });

  const missingCodes: string[] = [];
  const lines: ReportLineDraft[] = [];
  for (const account of accounts) {
    for (const asset of filterEligibleLicenseItems(account.items)) {
      const price = findCurrentLicensePrice(asset.product.licensePrices, now);
      if (price === null) {
        if (!missingCodes.includes(asset.product.code)) missingCodes.push(asset.product.code);
        continue;
      }
      const unitPrice = toNumber(price.amount);
      lines.push({
        organizationId,
        type: 'LICENSE',
        contractItemId: asset.id,
        productId: asset.productId,
        consumerAccountId: account.id,
        description: `${account.name} — ${asset.description}`,
        quantity: 1,
        unitPrice,
        amount: unitPrice,
      });
    }
  }
  if (missingCodes.length > 0) {
    const message = `Licença sem preço vigente: ${missingCodes.join(', ')}. Cadastre o preço no SUPORTE antes de gerar o fechamento.`;
    throw new ValidationError(message, { period: [message] });
  }
  return lines;
}

/** Uma linha de taxa por boleto Asaas pago desde o fechamento anterior. */
async function buildFeeLines(
  tx: TenantTransaction,
  organizationId: string,
): Promise<ReportLineDraft[]> {
  const previousReport = await tx.closingReport.findFirst({
    where: { organizationId },
    orderBy: { generatedAt: 'desc' },
    select: { generatedAt: true },
  });
  const paidCharges = await tx.charge.findMany({
    where: {
      organizationId,
      channel: 'ASAAS',
      status: 'PAGA',
      deletedAt: null,
      paidAt: previousReport === null ? { not: null } : { gt: previousReport.generatedAt },
    },
    include: {
      items: { where: { type: 'FEE' }, select: { id: true } },
      consumerAccount: { select: { name: true } },
    },
    orderBy: { paidAt: 'asc' },
  });

  return paidCharges
    .filter((charge) => charge.items.length > 0)
    .map((charge) => ({
      organizationId,
      type: 'FEE' as const,
      chargeId: charge.id,
      consumerAccountId: charge.consumerAccountId,
      description: `Taxa operacional R$ 2,00 — boleto de ${charge.consumerAccount.name} (${charge.period})`,
      quantity: 1,
      unitPrice: OPERATIONAL_FEE_AMOUNT,
      amount: OPERATIONAL_FEE_AMOUNT,
    }));
}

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

/** Emite a cobrança do relatório na conta Asaas do SUPORTE (simulada). */
export async function emitClosingReport(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = reportIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para emissão.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const report = await tx.closingReport.findFirst({
      where: { id: parsed.data.reportId, organizationId: session.organizationId },
      select: { id: true, status: true, period: true, totalAmount: true },
    });
    if (report === null) throw new NotFoundError('Fechamento não encontrado.');
    if (report.status !== 'GERADO') {
      throw new ConflictError('Fechamento já emitido ou encerrado.');
    }

    const now = new Date();
    const updated = await tx.closingReport.update({
      where: { id: report.id, organizationId: session.organizationId },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate: addDays(now, REPORT_DUE_DAYS),
        asaasChargeId: `asaas_sim_${randomUUID()}`,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'EMIT_CLOSING_REPORT',
      entityType: 'ClosingReport',
      entityId: report.id,
      before: { status: report.status },
      after: {
        status: updated.status,
        dueDate: updated.dueDate,
        total: toNumber(report.totalAmount),
      },
    });

    return updated;
  });
}
