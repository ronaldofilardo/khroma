import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { hasRolePermission } from '@/server/role-permissions';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope-guard';

const LICENSE_ORDER = { orderBy: { validFrom: 'desc' as const } } as const;

const ITEM_PRODUCT_SELECT = {
  id: true, code: true, name: true, isHardware: true, hasComodato: true, active: true,
  licensePrices: LICENSE_ORDER,
} as const;

const CATALOG_PRODUCT_SELECT = {
  id: true, code: true, name: true, isHardware: true, hasComodato: true,
  licensePrices: LICENSE_ORDER,
  hardwareServiceLinks: {
    select: {
      kind: true,
      service: { select: { id: true, code: true, name: true, active: true, licensePrices: LICENSE_ORDER } },
    },
  },
} as const;

const CHARGE_SELECT = {
  id: true, consumerAccountId: true, status: true, split: true,
  confirmedBy: true, boletoSentAt: true, integratorReportedPaidAt: true,
} as const;

const REQUEST_SELECT = {
  id: true, requestCode: true, contractItemId: true, consumerAccountId: true,
  productId: true, quantity: true, status: true, createdAt: true,
} as const;

/**
 * Leitura detalhada de uma única conta do Integrador (R-50), incluindo margens
 * ativas e termos travados apenas quando o papel possui `margin:read`.
 */
export async function getIntegratorAccountDetail(session: Session, accountId: string) {
  assertAuthorized(session, 'conta:read');
  assertIntegratorScope(session);
  const canReadMargin = hasRolePermission(session.role, 'margin:read');

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const [account, products, charges, openRequests, activeMargins, marginDefault] = await Promise.all([
      tx.consumerAccount.findFirst({
        where: { id: accountId, organizationId: session.organizationId, deletedAt: null },
        include: {
          items: {
            orderBy: { createdAt: 'asc' },
            where: { deletedAt: null },
            include: { equipmentKit: { select: { id: true, name: true } }, product: { select: ITEM_PRODUCT_SELECT } },
          },
        },
      }),
      tx.product.findMany({ where: { deletedAt: null, active: true }, orderBy: { name: 'asc' }, select: CATALOG_PRODUCT_SELECT }),
      tx.charge.findMany({
        where: { organizationId: session.organizationId, consumerAccountId: accountId, deletedAt: null },
        orderBy: { createdAt: 'asc' },
        select: CHARGE_SELECT,
      }),
      tx.equipmentRequest.findMany({
        where: { requesterOrgId: session.organizationId, consumerAccountId: accountId, status: { in: ['PENDENTE', 'ENCAMINHADO_SUPORTE'] } },
        orderBy: { createdAt: 'asc' },
        select: REQUEST_SELECT,
      }),
      canReadMargin
        ? tx.integratorMarginConfig.findMany({
            where: { organizationId: session.organizationId, consumerAccountId: accountId, status: 'ATIVO', deletedAt: null },
            select: { productId: true, marginPercent: true, marginAmount: true, finalClientAmount: true },
          })
        : Promise.resolve([]),
      canReadMargin && tx.integratorAccountMarginDefault
        ? tx.integratorAccountMarginDefault.findUnique({
            where: { consumerAccountId: accountId },
            select: { marginPercent: true, includeProductsInMargin: true, lockedAt: true },
          })
        : Promise.resolve(null),
    ]);

    if (account === null) return null;
    return { accounts: [account], products, charges, openRequests, activeMargins, marginDefault };
  });
}
