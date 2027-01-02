import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { getCachedPartnerProducts } from '@/server/catalog-cache';
import { hasRolePermission } from '@/server/role-permissions';
import type { Session } from '@/server/session';
import { assertIntegratorTeamScope } from './integrator-scope-guard';
import { loadXeqmateSignalsByAccounts } from '@/modules/equipment/server/xeqmate-account-signal-read';
import {
  CHARGE_SELECT,
  ITEM_PRODUCT_SELECT,
  REQUEST_SELECT,
} from './integrator-panel-selects';

/**
 * Leitura do painel do Integrador (Sprints C e D, §6.4): contas de consumidor
 * final com ativos e produtos disponíveis. RLS por organization_id (tenant do
 * integrador) — cada integrador enxerga somente as suas contas.
 */
type IntegratorPanelOptions = {
  readonly accountLimit?: number;
  readonly chargeLimit?: number;
  readonly query?: string;
  readonly crmPriceOnly?: boolean;
};

export async function listIntegratorPanel(session: Session, options?: IntegratorPanelOptions) {
  assertAuthorized(session, 'conta:read');
  assertIntegratorTeamScope(session);
  const canReadBilling = hasRolePermission(session.role, 'billing:read');
  const canReadEquipment = hasRolePermission(session.role, 'equipment:request');

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const [accounts, products, charges, openRequests] = await Promise.all([
      tx.consumerAccount.findMany({
        where: {
          organizationId: session.organizationId,
          deletedAt: null,
          ...(options?.query ? { name: { contains: options.query, mode: 'insensitive' } } : {}),
        },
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
        take: options?.accountLimit ?? 100,
      }),
      getCachedPartnerProducts({ crmPriceOnly: options?.crmPriceOnly }, tx),
      canReadBilling
        ? tx.charge.findMany({
            where: {
              organizationId: session.organizationId,
              channel: { not: 'INTEGRADOR_ASAAS' },
              deletedAt: null,
            },
            orderBy: { createdAt: 'asc' },
            select: CHARGE_SELECT,
            take: options?.chargeLimit ?? 300,
          })
        : Promise.resolve([]),
      canReadEquipment
        ? tx.equipmentRequest.findMany({
            where: {
              requesterOrgId: session.organizationId,
              status: { in: ['PENDENTE', 'ENCAMINHADO_SUPORTE'] },
            },
            orderBy: { createdAt: 'asc' },
            select: REQUEST_SELECT,
            take: 100,
          })
        : Promise.resolve([]),
    ]);

    const xeqmateSignals = await loadXeqmateSignalsByAccounts(
      tx,
      accounts.map((acc) => ({
        id: acc.id,
        organizationId: acc.organizationId,
        activeLicenseCount: acc.items.filter((entry) => entry.status === 'LIGADO' && entry.activationStatus === 'ATIVO').length,
      })),
    );
    return { accounts, products, charges, openRequests, xeqmateSignals };
  });
}

/** Produtos ativos do catálogo disponíveis para vincular a contas. */
export async function listAvailableProducts(session: Session) {
  const perm = session.role === 'GESTOR' ? 'config:read' : 'conta:read';
  assertAuthorized(session, perm);

  return executeTenantTransaction(session, perm, async (tx) => {
    const products = await getCachedPartnerProducts(undefined, tx);
    return [...products]
      .sort((first, second) => first.code.localeCompare(second.code))
      .slice(0, 200)
      .map(({ id, code, name }) => ({ id, code, name }));
  });
}
