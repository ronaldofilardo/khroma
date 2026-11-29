import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope-guard';

/**
 * Leitura do painel do Integrador (Sprints C e D, §6.4): contas de consumidor
 * final com ativos e produtos disponíveis. RLS por organization_id (tenant do
 * integrador) — cada integrador enxerga somente as suas contas.
 */
export async function listIntegratorPanel(session: Session) {
  assertAuthorized(session, 'conta:read');
  assertIntegratorScope(session);

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const [accounts, products, charges] = await Promise.all([
      tx.consumerAccount.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          items: {
            orderBy: { createdAt: 'asc' },
            where: { deletedAt: null },
            include: {
              equipmentCombo: { select: { id: true, name: true } },
              product: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  isHardware: true,
                  active: true,
                  licensePrices: { orderBy: { validFrom: 'desc' } },
                },
              },
            },
          },
        },
      }),
      tx.product.findMany({
        where: { deletedAt: null, active: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          isHardware: true,
          hasComodato: true,
          licensePrices: { orderBy: { validFrom: 'desc' } },
          hardwareServiceLinks: {
            select: {
              kind: true,
              service: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  active: true,
                  licensePrices: { orderBy: { validFrom: 'desc' } },
                },
              },
            },
          },
        },
      }),
      tx.charge.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          consumerAccountId: true,
          status: true,
          confirmedBy: true,
          boletoSentAt: true,
          integratorReportedPaidAt: true,
        },
      }),
    ]);

    return { accounts, products, charges };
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
