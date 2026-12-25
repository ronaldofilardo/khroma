import { cache } from 'react';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { hasRolePermission } from '@/server/role-permissions';
import { markAcceptancesVerifiedInRequest } from '@/server/request-acceptance-cache';
import type { Session } from '@/server/session';
import {
  getRequiredDocumentTypesForUser,
  requiresAcceptance,
} from '@/modules/compliance/domain/acceptance-policy-rules';
import {
  getPendingVersions,
  type CurrentLegalVersion,
} from '@/modules/compliance/domain/acceptance-rules';
import {
  findAcceptedVersionIds,
  listCurrentVersionIds,
  listCurrentVersions,
  resolveRequiredTypesForSession,
} from '@/modules/compliance/server/acceptance-queries';
import { countUnreadNotificationsInTx } from '@/modules/notifications/server/notification-repository';

type PainelOrganizationHeader = {
  readonly name: string;
  readonly isDistributor: boolean;
};

type PainelBootstrapResult = {
  readonly pendingAcceptances: CurrentLegalVersion[];
  readonly organization: PainelOrganizationHeader | null;
  readonly unreadNotificationCount: number;
};

/**
 * Carrega em uma única transação tenant os aceites pendentes do perfil,
 * o cabeçalho da organização e a contagem de notificações (exceto ESTOQUISTA).
 */
export async function loadPainelBootstrap(session: Session): Promise<PainelBootstrapResult> {
  assertAuthorized(session, 'organization:read');
  const needsAcceptanceCheck = requiresAcceptance(session.role);
  if (needsAcceptanceCheck) {
    assertAuthorized(session, 'compliance:accept');
  }

  return executeTenantTransaction(session, 'session:read-own', async (tx) => {
    let prefetchedOrg: PainelOrganizationHeader | null | undefined;
    if (needsAcceptanceCheck) {
      let requiredTypes;
      if (session.role === 'INTEGRADOR') {
        const orgRecord = await tx.organization.findUnique({
          where: { id: session.organizationId },
          select: { name: true, isDistributor: true, managerId: true },
        });
        prefetchedOrg = orgRecord
          ? { name: orgRecord.name, isDistributor: orgRecord.isDistributor }
          : null;
        requiredTypes = getRequiredDocumentTypesForUser(
          session.role,
          orgRecord?.managerId !== null && orgRecord?.managerId !== undefined,
        );
      } else {
        requiredTypes = await resolveRequiredTypesForSession(tx, session);
      }
      const currentIds = await listCurrentVersionIds(tx, requiredTypes);
      if (currentIds.length > 0) {
        const acceptedIds = await findAcceptedVersionIds(tx, session.userId, currentIds);
        if (currentIds.some((id) => !acceptedIds.has(id))) {
          const currentVersions = await listCurrentVersions(tx, requiredTypes);
          return {
            pendingAcceptances: getPendingVersions(currentVersions, acceptedIds),
            organization: null,
            unreadNotificationCount: 0,
          };
        }
      }
      markAcceptancesVerifiedInRequest(session);
    }

    const canReadNotifications = hasRolePermission(session.role, 'notification:read');
    const organizationPromise =
      prefetchedOrg !== undefined
        ? Promise.resolve(prefetchedOrg)
        : tx.organization.findUnique({
            where: { id: session.organizationId },
            select: { name: true, isDistributor: true },
          });
    const [organization, counts] = await Promise.all([
      organizationPromise,
      canReadNotifications
        ? countUnreadNotificationsInTx(tx, session.userId)
        : Promise.resolve({ pendingCount: 0, unreadAvisoCount: 0, totalCount: 0 }),
    ]);

    return {
      pendingAcceptances: [],
      organization,
      unreadNotificationCount: counts.totalCount,
    };
  });
}

/** Deduplica o bootstrap do painel dentro da mesma renderização RSC. */
export const getCachedPainelBootstrap = cache(loadPainelBootstrap);
