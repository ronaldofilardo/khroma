import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

/**
 * Leitura do histórico de versões dos valores de comodato (escopo global).
 */
export async function listComodatoPriceVersions(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const versions = await tx.comodatoPriceVersion.findMany({
      orderBy: { version: 'desc' },
      include: {
        _count: { select: { entries: true } },
      },
    });
    return versions;
  });
}
