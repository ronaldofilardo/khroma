import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { markInventoryInstalled } from './contract-inventory-sync';
import { findReceiptLinkCandidates } from './receipt-link-candidates';

function normalizeSerials(serialNumbers: readonly string[]): string[] {
  return [...new Set(serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
}

/**
 * Efetiva os vínculos detectados entre seriais recebidos e ativos que aguardavam
 * remessa. Reexecuta a detecção na mesma transação para garantir consistência.
 */
export async function applyReceiptLinks(
  session: Session,
  serialNumbers: readonly string[],
): Promise<{ readonly linked: number; readonly skipped: number }> {
  assertAuthorized(session, 'equipment:receive');
  assertAuthorized(session, 'conta:manage');
  const unique = normalizeSerials(serialNumbers);
  if (unique.length === 0) return { linked: 0, skipped: 0 };

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const candidates = await findReceiptLinkCandidates(tx, session.organizationId, unique);
    let linked = 0;

    for (const candidate of candidates) {
      const itemUpdate = await tx.contractItem.updateMany({
        where: { id: candidate.itemId, serialNumber: null },
        data: { serialNumber: candidate.serialNumber },
      });
      if (itemUpdate.count !== 1) continue;

      await markInventoryInstalled(tx, {
        serialNumber: candidate.serialNumber,
        organizationId: session.organizationId,
        consumerAccountId: candidate.consumerAccountId,
        tracked: true,
        now: new Date(),
      });
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'AUTO_LINK_RECEIVED_SERIAL',
        entityType: 'ContractItem',
        entityId: candidate.itemId,
        after: { serialNumber: candidate.serialNumber },
      });
      linked += 1;
    }

    return { linked, skipped: candidates.length - linked };
  });
}
