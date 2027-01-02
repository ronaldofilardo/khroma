import { executeSystemTransaction } from '@/server/tenant-transaction';
import { getCachedDelinquencyPolicies } from '@/server/global-config-cache';
import { recordAudit } from '@/server/audit';
import { findCurrentPolicy } from '@/modules/catalog/domain/catalog-vigency-rules';
import { evaluateAccess } from '@/modules/billing/domain/billing-rules';
import { openBlock } from '@/modules/billing/server/access-block-service';
import { syncOverdueComplements } from '@/modules/billing/server/complement-access-sync';
import { syncOverdueComodatoInstallments } from '@/modules/billing/server/comodato-overdue-sync';

/**
 * Estado de acesso: avaliação preguiça de vencidos e bloqueio auditado (D-21).
 * Sem sessão de usuário: o ator é o SISTEMA.
 */

const DEFAULT_BLOCK_AFTER_DAYS = 15; // Alinhado com prisma/schema.prisma (Decisão 5A)

export async function ensureAccessState(organizationId: string): Promise<void> {
  const cachedPoliciesOutsideTx =
    process.env.VITEST === 'true' ? null : await getCachedDelinquencyPolicies();

  await executeSystemTransaction(async (tx) => {
    const today = new Date();
    const [charges, reports, policies] = await Promise.all([
      tx.charge.findMany({
        where: { organizationId, deletedAt: null, status: { in: ['EMITIDA', 'VENCIDA'] } },
        select: { id: true, consumerAccountId: true, dueDate: true, status: true, channel: true },
      }),
      tx.closingReport.findMany({
        where: { organizationId, status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
        select: { id: true, dueDate: true, status: true },
      }),
      cachedPoliciesOutsideTx !== null
        ? Promise.resolve(cachedPoliciesOutsideTx)
        : getCachedDelinquencyPolicies(tx),
    ]);

    const policy = findCurrentPolicy(policies, today);
    const evaluation = evaluateAccess({
      today,
      charges: charges.map((charge) => ({
        ...charge,
        blockEligible: charge.channel !== 'INTEGRADOR_ASAAS',
      })),
      reports,
      blockAfterDays: policy?.blockAfterDays ?? DEFAULT_BLOCK_AFTER_DAYS,
      toleranceDays: policy?.toleranceDays ?? 0,
    });

    for (const chargeId of evaluation.overdueChargeIds) {
      const updated = await tx.charge.updateMany({
        where: { id: chargeId, organizationId, status: 'EMITIDA' },
        data: { status: 'VENCIDA' },
      });
      if (updated.count === 1) {
        await recordAudit(tx, null, organizationId, {
          action: 'MARK_CHARGE_OVERDUE',
          entityType: 'Charge',
          entityId: chargeId,
          before: { status: 'EMITIDA' },
          after: { status: 'VENCIDA' },
        });
      }
    }

    for (const reportId of evaluation.overdueReportIds) {
      const updated = await tx.closingReport.updateMany({
        where: { id: reportId, organizationId, status: 'AGUARDANDO_PAGAMENTO' },
        data: { status: 'VENCIDO' },
      });
      if (updated.count === 1) {
        await recordAudit(tx, null, organizationId, {
          action: 'MARK_REPORT_OVERDUE',
          entityType: 'ClosingReport',
          entityId: reportId,
          before: { status: 'AGUARDANDO_PAGAMENTO' },
          after: { status: 'VENCIDO' },
        });
      }
    }

    for (const block of evaluation.contaBlocks) {
      await openBlock(tx, organizationId, {
        scope: 'CONTA',
        consumerAccountId: block.consumerAccountId,
        reason: block.reason,
      });
    }

    const hasOverdueComplement = await syncOverdueComplements(tx, organizationId, today);
    await syncOverdueComodatoInstallments(tx, organizationId, today);

    if (evaluation.integradorBlock || hasOverdueComplement) {
      await openBlock(tx, organizationId, {
        scope: 'INTEGRADOR',
        consumerAccountId: null,
        reason: 'Relatório de fechamento não quitado na data limite (D-21).',
      });
    }
  });
}
