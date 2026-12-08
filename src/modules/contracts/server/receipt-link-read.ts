import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import type { DetectedReceiptLink } from '../domain/receipt-link';
import { findReceiptLinkCandidates } from './receipt-link-candidates';

function normalizeSerials(serialNumbers: readonly string[]): string[] {
  return [...new Set(serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
}

/** Lista os vínculos de S/N detectáveis após o recebimento no estoque consignado. */
export async function detectReceiptLinks(
  session: Session,
  serialNumbers: readonly string[],
): Promise<readonly DetectedReceiptLink[]> {
  assertAuthorized(session, 'equipment:receive');
  const unique = normalizeSerials(serialNumbers);
  if (unique.length === 0) return [];

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const candidates = await findReceiptLinkCandidates(tx, session.organizationId, unique);
    return candidates.map((candidate) => ({
      serialNumber: candidate.serialNumber,
      itemId: candidate.itemId,
      itemDescription: candidate.itemDescription,
      productLabel: candidate.productLabel,
      accountId: candidate.accountId,
      accountName: candidate.accountName,
    }));
  });
}
