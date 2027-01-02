import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { notifyClosingReportOverdue } from './billing-asaas-notifications';
import { lockChargeForUpdate } from './charge-lock';

async function applyComplementOrComodatoOverdue(
  tx: TenantTransaction,
  asaasChargeId: string,
): Promise<string | null> {
  if (typeof tx.closingComplementCharge?.findUnique === 'function') {
    const comp = await tx.closingComplementCharge.findUnique({ where: { asaasChargeId } });
    if (comp) {
      if (comp.status !== 'AGUARDANDO_PAGAMENTO') return 'IGNORED';
      const res = await tx.closingComplementCharge.updateMany({
        where: { id: comp.id, organizationId: comp.organizationId, status: 'AGUARDANDO_PAGAMENTO' },
        data: { status: 'VENCIDO' },
      });
      if (res.count === 0) return 'IGNORED';
      await recordAudit(tx, null, comp.organizationId, {
        action: 'MARK_COMPLEMENT_OVERDUE', entityType: 'ClosingComplementCharge', entityId: comp.id,
        before: { status: 'AGUARDANDO_PAGAMENTO' }, after: { status: 'VENCIDO' },
      });
      return 'PROCESSED';
    }
  }
  if (typeof tx.comodatoInstallment?.findUnique === 'function') {
    const inst = await tx.comodatoInstallment.findUnique({ where: { asaasChargeId } });
    if (inst) {
      if (inst.status !== 'EMITIDA') return 'IGNORED';
      const res = await tx.comodatoInstallment.updateMany({
        where: { id: inst.id, organizationId: inst.organizationId, status: 'EMITIDA' },
        data: { status: 'VENCIDA' },
      });
      if (res.count === 0) return 'IGNORED';
      await recordAudit(tx, null, inst.organizationId, {
        action: 'MARK_COMODATO_INSTALLMENT_OVERDUE', entityType: 'ComodatoInstallment', entityId: inst.id,
        before: { status: 'EMITIDA' }, after: { status: 'VENCIDA' },
      });
      return 'PROCESSED';
    }
  }
  return null;
}

export async function applyGlobalOverdue(
  tx: TenantTransaction,
  asaasChargeId: string,
): Promise<string> {
  const charge = await tx.charge.findUnique({ where: { asaasChargeId } });
  if (charge && charge.channel !== 'INTEGRADOR_ASAAS' && charge.status === 'EMITIDA') {
    await lockChargeForUpdate(tx, charge.id);
    const res = await tx.charge.updateMany({
      where: { id: charge.id, organizationId: charge.organizationId, status: 'EMITIDA' },
      data: { status: 'VENCIDA' },
    });
    if (res.count === 0) return 'IGNORED';
    await recordAudit(tx, null, charge.organizationId, {
      action: 'MARK_CHARGE_OVERDUE', entityType: 'Charge', entityId: charge.id,
      before: { status: 'EMITIDA' }, after: { status: 'VENCIDA' },
    });
    return 'PROCESSED';
  }
  const report = await tx.closingReport.findUnique({ where: { asaasChargeId } });
  if (report && report.status === 'AGUARDANDO_PAGAMENTO') {
    const res = await tx.closingReport.updateMany({
      where: { id: report.id, organizationId: report.organizationId, status: 'AGUARDANDO_PAGAMENTO' },
      data: { status: 'VENCIDO' },
    });
    if (res.count === 0) return 'IGNORED';
    await recordAudit(tx, null, report.organizationId, {
      action: 'MARK_REPORT_OVERDUE', entityType: 'ClosingReport', entityId: report.id,
      before: { status: 'AGUARDANDO_PAGAMENTO' }, after: { status: 'VENCIDO' },
    });
    await notifyClosingReportOverdue(tx, { reportId: report.id, organizationId: report.organizationId });
    return 'PROCESSED';
  }
  if (charge || report) return 'IGNORED';
  return (await applyComplementOrComodatoOverdue(tx, asaasChargeId)) ?? 'NOT_FOUND';
}
