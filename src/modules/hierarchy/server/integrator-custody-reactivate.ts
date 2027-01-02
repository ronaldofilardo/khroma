import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Reativa automaticamente usuários IN_CUSTODY quando o integrador sai de
 * custódia (Decisão 2A). Usuários SUSPENDED ou DEPARTED permanecem inalterados.
 */
export async function reactivateCustodiedUsers(
  tx: TenantTransaction,
  organizationId: string,
): Promise<number> {
  if (typeof tx.user?.updateMany !== 'function') return 0;
  const result = await tx.user.updateMany({
    where: {
      organizationId,
      status: 'IN_CUSTODY',
      deletedAt: null,
    },
    data: { status: 'ACTIVE' },
  });
  return result?.count ?? 0;
}
