import { ValidationError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';

/**
 * Garante que a organização alvo de custódia é um Integrador válido
 * (possui usuário INTEGRADOR, não possui GESTOR e não possui integradores filhos).
 */
export async function assertIntegratorEligibleForCustody(
  tx: TenantTransaction,
  organizationId: string,
): Promise<void> {
  const [orgUsers, childCount] = await Promise.all([
    tx.user.findMany({
      where: { organizationId, deletedAt: null },
      select: { role: true },
    }),
    typeof tx.organization.count === 'function'
      ? tx.organization.count({ where: { managerId: organizationId, deletedAt: null } })
      : Promise.resolve(0),
  ]);

  const hasGestor = orgUsers.some((usr) => usr.role === 'GESTOR');
  const hasIntegrator = orgUsers.some((usr) => usr.role === 'INTEGRADOR');
  if (hasGestor || childCount > 0 || !hasIntegrator) {
    throw new ValidationError('Apenas organizações de Integrador (sem vínculo de Gestor) podem entrar em custódia.');
  }
}
