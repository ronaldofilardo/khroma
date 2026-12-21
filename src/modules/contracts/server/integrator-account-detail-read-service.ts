import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { hasRolePermission } from '@/server/role-permissions';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope-guard';
import { loadXeqmateSignalsByAccounts } from '@/modules/equipment/server/xeqmate-account-signal-read';
import { queryInstalledBundleSerialsTx } from './installed-bundle-read';
import {
  CATALOG_PRODUCT_SELECT,
  CHARGE_SELECT,
  ITEM_PRODUCT_SELECT,
  REQUEST_SELECT,
} from './integrator-panel-selects';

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
            include: {
              equipmentKit: { select: { id: true, name: true } },
              product: { select: ITEM_PRODUCT_SELECT },
              installationPoint: {
                select: {
                  id: true, name: true, isIndoor: true,
                  subdivision: { select: { name: true } },
                  location: { select: { id: true, name: true, latitude: true, longitude: true, accuracyMeters: true } },
                },
              },
            },
          },
        },
      }),
      tx.product.findMany({ where: { deletedAt: null, active: true }, orderBy: { name: 'asc' }, select: CATALOG_PRODUCT_SELECT }),
      tx.charge.findMany({
        where: {
          organizationId: session.organizationId,
          consumerAccountId: accountId,
          channel: { not: 'INTEGRADOR_ASAAS' },
          deletedAt: null,
        },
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
    const hasCpf = Boolean(
      account.document || account.responsibleCpf || account.documentEncrypted || account.responsibleCpfEncrypted,
    );
    const hasGeolocation = account.items.some((entry) => entry.latitude !== null || entry.longitude !== null);
    if (hasCpf || hasGeolocation) {
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'READ_CONSUMER_SENSITIVE_DATA',
        entityType: 'ConsumerAccount',
        entityId: account.id,
        after: { role: session.role, hasCpf, hasGeolocation },
      });
    }
    const installedSerials = account.items
      .map((entry) => entry.serialNumber)
      .filter((sn): sn is string => Boolean(sn));
    const [xeqmateSignals, installedBundles] = await Promise.all([
      loadXeqmateSignalsByAccounts(tx, [{
        id: account.id,
        organizationId: account.organizationId,
        activeLicenseCount: account.items.filter((entry) => entry.status === 'LIGADO' && entry.activationStatus === 'ATIVO').length,
      }]),
      queryInstalledBundleSerialsTx(tx, session.organizationId, installedSerials),
    ]);
    return { accounts: [account], products, charges, openRequests, activeMargins, marginDefault, xeqmateSignals, installedBundles };
  });
}
