import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { getCachedPartnerProducts } from '@/server/catalog-cache';
import { hasRolePermission } from '@/server/role-permissions';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorTeamScope } from './integrator-scope-guard';
import { loadXeqmateSignalsByAccounts } from '@/modules/equipment/server/xeqmate-account-signal-read';
import { queryInstalledBundleSerialsTx } from './installed-bundle-read';
import { ITEM_PRODUCT_SELECT } from './integrator-panel-selects';
import { loadAccountDetailOptionalReads } from './account-detail-optional-reads';

/**
 * Leitura detalhada de uma única conta do Integrador (R-50), incluindo margens,
 * cobranças e remessas apenas quando o papel possui as permissões RBAC.
 */
export async function getIntegratorAccountDetail(session: Session, accountId: string) {
  assertAuthorized(session, 'conta:read');
  assertIntegratorTeamScope(session);
  const canReadBilling = hasRolePermission(session.role, 'billing:read');
  const canReadEquipment = hasRolePermission(session.role, 'equipment:request');
  const canReadMargin = hasRolePermission(session.role, 'margin:read');

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const [account, products, optionalReads] = await Promise.all([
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
      getCachedPartnerProducts(undefined, tx),
      loadAccountDetailOptionalReads(tx, {
        organizationId: session.organizationId,
        accountId,
        canReadBilling,
        canReadEquipment,
        canReadMargin,
      }),
    ]);

    if (account === null) return null;
    const hasCpf = Boolean(account.documentEncrypted || account.responsibleCpfEncrypted);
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
    return {
      accounts: [account],
      products,
      ...optionalReads,
      xeqmateSignals,
      installedBundles,
    };
  });
}
