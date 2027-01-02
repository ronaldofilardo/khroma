import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Transfere automaticamente as rotas DDD ativas do gestor de origem para o
 * gestor de destino na mesma transação da transferência de carteira (Decisão 3A).
 */
export async function transferActiveDddRoutes(
  tx: TenantTransaction,
  fromManagerOrgId: string,
  toManagerOrgId: string,
  actorUserId: string,
): Promise<number> {
  if (typeof tx.dddRoute?.updateMany !== 'function') return 0;
  const result = await tx.dddRoute.updateMany({
    where: { responsibleOrgId: fromManagerOrgId, active: true },
    data: { responsibleOrgId: toManagerOrgId, updatedBy: actorUserId },
  });
  return result?.count ?? 0;
}
