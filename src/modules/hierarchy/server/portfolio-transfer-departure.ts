import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Desliga GESTOR e COORDENADOR da organização de origem após transferência
 * de carteira e revoga todas as sessões ativas desses usuários.
 */
export async function departOriginManagerTeam(
  tx: TenantTransaction,
  originOrgId: string,
): Promise<void> {
  await tx.user.updateMany({
    where: {
      organizationId: originOrgId,
      role: { in: ['GESTOR', 'COORDENADOR'] },
    },
    data: { status: 'DEPARTED' },
  });

  if (typeof tx.session?.updateMany === 'function') {
    await tx.session.updateMany({
      where: {
        user: {
          organizationId: originOrgId,
          role: { in: ['GESTOR', 'COORDENADOR'] },
        },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }
}
