import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope-guard';
import {
  CATALOG_PRODUCT_SELECT,
  CHARGE_SELECT,
  ITEM_PRODUCT_SELECT,
  REQUEST_SELECT,
} from './integrator-panel-selects';

/**
 * Leitura do painel do Integrador (Sprints C e D, §6.4): contas de consumidor
 * final com ativos e produtos disponíveis. RLS por organization_id (tenant do
 * integrador) — cada integrador enxerga somente as suas contas.
 */
export async function listIntegratorPanel(session: Session) {
  assertAuthorized(session, 'conta:read');
  assertIntegratorScope(session);

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const [accounts, products, charges, openRequests] = await Promise.all([
      tx.consumerAccount.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          items: {
            orderBy: { createdAt: 'asc' },
            where: { deletedAt: null },
            include: {
              equipmentKit: { select: { id: true, name: true } },
              product: { select: ITEM_PRODUCT_SELECT },
            },
          },
        },
      }),
      tx.product.findMany({
        where: { deletedAt: null, active: true },
        orderBy: { name: 'asc' },
        select: CATALOG_PRODUCT_SELECT,
      }),
      tx.charge.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
        select: CHARGE_SELECT,
      }),
      tx.equipmentRequest.findMany({
        where: {
          requesterOrgId: session.organizationId,
          status: { in: ['PENDENTE', 'ENCAMINHADO_SUPORTE'] },
        },
        orderBy: { createdAt: 'asc' },
        select: REQUEST_SELECT,
      }),
    ]);

    return { accounts, products, charges, openRequests };
  });
}

/** Produtos ativos do catálogo disponíveis para vincular a contas. */
export async function listAvailableProducts(session: Session) {
  const perm = session.role === 'GESTOR' ? 'config:read' : 'conta:read';
  assertAuthorized(session, perm);

  return executeTenantTransaction(session, perm, async (tx) => {
    return tx.product.findMany({
      where: { deletedAt: null, active: true },
      orderBy: { code: 'asc' },
      select: { id: true, code: true, name: true },
    });
  });
}
