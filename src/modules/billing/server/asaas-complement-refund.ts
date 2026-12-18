import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';

/** Reverte quitação de cobrança complementar de fechamento após estorno no Asaas. */
export async function applyComplementChargeRefund(
  tx: TenantTransaction,
  asaasChargeId: string,
): Promise<'PROCESSED' | 'IGNORED' | 'NOT_FOUND'> {
  if (typeof tx.closingComplementCharge?.findUnique !== 'function') return 'NOT_FOUND';
  const complement = await tx.closingComplementCharge.findUnique({ where: { asaasChargeId } });
  if (!complement) return 'NOT_FOUND';
  if (complement.status !== 'QUITADO') return 'IGNORED';

  await tx.closingComplementCharge.update({
    where: { id: complement.id, organizationId: complement.organizationId },
    data: { status: 'AGUARDANDO_PAGAMENTO', paidAt: null },
  });
  await recordAudit(tx, null, complement.organizationId, {
    action: 'REFUND_CLOSING_COMPLEMENT',
    entityType: 'ClosingComplementCharge',
    entityId: complement.id,
    before: { status: 'QUITADO' },
    after: { status: 'AGUARDANDO_PAGAMENTO' },
  });
  return 'PROCESSED';
}
