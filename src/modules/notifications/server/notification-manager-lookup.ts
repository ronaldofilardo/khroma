import type { TenantTransaction } from '@/server/tenant-transaction';

export async function resolveOrgManagerIdInTx(
  tx: TenantTransaction,
  organizationId: string | null | undefined,
  explicitManagerId?: string | null,
): Promise<string | null> {
  if (explicitManagerId !== undefined) return explicitManagerId;
  if (!organizationId || typeof tx.organization?.findUnique !== 'function') return null;
  const org = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { managerId: true },
  });
  return org?.managerId ?? null;
}
