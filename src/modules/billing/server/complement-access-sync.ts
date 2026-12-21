import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';

/**
 * Avalia cobranças complementares do fechamento vencidas (G9):
 * marca AGUARDANDO_PAGAMENTO vencida como VENCIDO e indica necessidade de bloqueio do integrador.
 */
export async function syncOverdueComplements(
  tx: TenantTransaction,
  organizationId: string,
  today: Date,
): Promise<boolean> {
  if (typeof tx.closingComplementCharge?.findMany !== 'function') return false;
  const complements = await tx.closingComplementCharge.findMany({
    where: { organizationId, status: { in: ['AGUARDANDO_PAGAMENTO', 'VENCIDO'] } },
    select: { id: true, dueDate: true, status: true },
  });
  if (!Array.isArray(complements)) return false;

  let hasOverdue = false;
  for (const complement of complements) {
    if (complement.dueDate.getTime() >= today.getTime()) continue;
    hasOverdue = true;
    if (complement.status === 'AGUARDANDO_PAGAMENTO') {
      const updated = await tx.closingComplementCharge.updateMany({
        where: { id: complement.id, status: 'AGUARDANDO_PAGAMENTO' },
        data: { status: 'VENCIDO' },
      });
      if (updated.count === 1) {
        await recordAudit(tx, null, organizationId, {
          action: 'MARK_COMPLEMENT_OVERDUE',
          entityType: 'ClosingComplementCharge',
          entityId: complement.id,
          before: { status: 'AGUARDANDO_PAGAMENTO' },
          after: { status: 'VENCIDO' },
        });
      }
    }
  }
  return hasOverdue;
}
