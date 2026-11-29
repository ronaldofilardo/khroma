import { ForbiddenError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { FaturamentoFilters } from '@/modules/billing/domain/faturamento-types';
import type { Session } from '@/server/session';

/**
 * Carteira visível no painel de faturamento por escopo de sessão:
 * SUPORTE vê todas as parceiras, GESTOR vê a própria carteira e o
 * INTEGRADOR vê apenas a própria organização.
 */
export async function resolveAllowedIntegratorIds(
  tx: TenantTransaction,
  session: Session,
  filters: FaturamentoFilters,
): Promise<string[]> {
  let allowed: string[] = [];
  if (session.scope === 'SUPORTE') {
    const partnerOrgs = await tx.organization.findMany({
      where: { kind: 'PARCEIRA', deletedAt: null },
      select: { id: true },
    });
    allowed = partnerOrgs.map((org) => org.id);
  } else if (session.scope === 'GESTOR') {
    const portfolioOrgs = await tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    allowed = portfolioOrgs.map((org) => org.id);
  } else {
    allowed = [session.organizationId];
  }

  if (filters.integratorId) {
    if (!allowed.includes(filters.integratorId)) {
      throw new ForbiddenError('Integrador fora do escopo permitido.');
    }
    return [filters.integratorId];
  }
  return allowed;
}
