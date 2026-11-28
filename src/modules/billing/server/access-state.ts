import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { findCurrentPolicy } from '@/modules/catalog/domain/catalog-rules';
import { evaluateAccess } from '@/modules/billing/domain/billing-rules';

/**
 * Estado de acesso: avaliação preguiça de vencidos e bloqueio auditado (D-21).
 * Sem sessão de usuário: o ator é o SISTEMA.
 */

const DEFAULT_BLOCK_AFTER_DAYS = 5; // Q-07: valor padrão da política (FASE 2)

// ---------------------------------------------------------------------------
// Estado de acesso: avaliação preguiça (VENCIDA/BLOQUEIO) — ator SISTEMA
// ---------------------------------------------------------------------------

export async function ensureAccessState(organizationId: string): Promise<void> {
  await executeSystemTransaction(async (tx) => {
    const today = new Date();
    const [charges, reports, policies] = await Promise.all([
      tx.charge.findMany({
        where: { organizationId, deletedAt: null, status: { in: ['EMITIDA', 'VENCIDA'] } },
        select: { id: true, consumerAccountId: true, dueDate: true, status: true },
      }),
      tx.closingReport.findMany({
        where: { organizationId, status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
        select: { id: true, dueDate: true, status: true },
      }),
      tx.delinquencyPolicy.findMany({ select: { blockAfterDays: true, validFrom: true, validTo: true } }),
    ]);

    const policy = findCurrentPolicy(policies, today);
    const evaluation = evaluateAccess({
      today,
      charges,
      reports,
      blockAfterDays: policy?.blockAfterDays ?? DEFAULT_BLOCK_AFTER_DAYS,
    });

    for (const chargeId of evaluation.overdueChargeIds) {
      const updated = await tx.charge.update({
        where: { id: chargeId, organizationId },
        data: { status: 'VENCIDA' },
      });
      await recordAudit(tx, null, organizationId, {
        action: 'MARK_CHARGE_OVERDUE',
        entityType: 'Charge',
        entityId: chargeId,
        before: { status: 'EMITIDA' },
        after: { status: updated.status },
      });
    }

    for (const reportId of evaluation.overdueReportIds) {
      const updated = await tx.closingReport.update({
        where: { id: reportId, organizationId },
        data: { status: 'VENCIDO' },
      });
      await recordAudit(tx, null, organizationId, {
        action: 'MARK_REPORT_OVERDUE',
        entityType: 'ClosingReport',
        entityId: reportId,
        before: { status: 'AGUARDANDO_PAGAMENTO' },
        after: { status: updated.status },
      });
    }

    for (const block of evaluation.contaBlocks) {
      await openBlock(tx, organizationId, {
        scope: 'CONTA',
        consumerAccountId: block.consumerAccountId,
        reason: block.reason,
      });
    }

    if (evaluation.integradorBlock) {
      await openBlock(tx, organizationId, {
        scope: 'INTEGRADOR',
        consumerAccountId: null,
        reason: 'Relatório de fechamento não quitado na data limite (D-21).',
      });
    }
  });
}

async function openBlock(
  tx: TenantTransaction,
  organizationId: string,
  input: { scope: 'CONTA' | 'INTEGRADOR'; consumerAccountId: string | null; reason: string },
): Promise<void> {
  const open = await tx.accessBlock.findFirst({
    where: {
      organizationId,
      scope: input.scope,
      consumerAccountId: input.consumerAccountId,
      endedAt: null,
    },
    select: { id: true },
  });
  if (open !== null) return;

  const created = await tx.accessBlock.create({
    data: {
      organizationId,
      scope: input.scope,
      consumerAccountId: input.consumerAccountId,
      reason: input.reason,
    },
  });
  await recordAudit(tx, null, organizationId, {
    action: 'BLOCK_ACCESS',
    entityType: 'AccessBlock',
    entityId: created.id,
    after: { scope: input.scope, consumerAccountId: input.consumerAccountId, reason: input.reason },
  });
}

export async function releaseBlocks(
  tx: TenantTransaction,
  organizationId: string,
  input: { scope: 'CONTA' | 'INTEGRADOR'; consumerAccountId: string | null; reason: string },
): Promise<number> {
  const open = await tx.accessBlock.findMany({
    where: {
      organizationId,
      scope: input.scope,
      consumerAccountId: input.consumerAccountId,
      endedAt: null,
    },
  });
  const now = new Date();
  for (const block of open) {
    await tx.accessBlock.update({
      where: { id: block.id, organizationId },
      data: { endedAt: now },
    });
    await recordAudit(tx, null, organizationId, {
      action: 'RELEASE_ACCESS',
      entityType: 'AccessBlock',
      entityId: block.id,
      before: { endedAt: null, reason: block.reason },
      after: { endedAt: now, reason: input.reason },
    });
  }
  return open.length;
}
