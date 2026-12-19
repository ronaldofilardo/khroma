import { cache } from 'react';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { markAcceptancesVerifiedInRequest } from '@/server/request-acceptance-cache';
import type { Session } from '@/server/session';
import {
  getPendingVersions,
  requiresAcceptance,
  type CurrentLegalVersion,
} from '@/modules/compliance/domain/acceptance-rules';
import {
  findAcceptedVersionIds,
  listCurrentVersionIds,
  listCurrentVersions,
} from '@/modules/compliance/server/acceptance-queries';

export type PainelOrganizationHeader = {
  readonly name: string;
  readonly isDistributor: boolean;
};

export type PainelBootstrapResult = {
  readonly pendingAcceptances: CurrentLegalVersion[];
  readonly organization: PainelOrganizationHeader | null;
};

/**
 * Carrega em uma única transação tenant os aceites pendentes e o cabeçalho
 * da organização para o PainelLayout, preservando o AcceptanceGate e RBAC.
 */
export async function loadPainelBootstrap(session: Session): Promise<PainelBootstrapResult> {
  assertAuthorized(session, 'organization:read');
  const needsAcceptanceCheck = requiresAcceptance(session.role);
  if (needsAcceptanceCheck) {
    assertAuthorized(session, 'compliance:accept');
  }

  return executeTenantTransaction(session, 'session:read-own', async (tx) => {
    if (needsAcceptanceCheck) {
      const currentIds = await listCurrentVersionIds(tx);
      if (currentIds.length > 0) {
        const acceptedIds = await findAcceptedVersionIds(tx, session.userId, currentIds);
        if (currentIds.some((id) => !acceptedIds.has(id))) {
          const currentVersions = await listCurrentVersions(tx);
          return {
            pendingAcceptances: getPendingVersions(currentVersions, acceptedIds),
            organization: null,
          };
        }
      }
      markAcceptancesVerifiedInRequest(session);
    }

    const organization = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: { name: true, isDistributor: true },
    });

    return {
      pendingAcceptances: [],
      organization,
    };
  });
}

/** Deduplica o bootstrap do painel dentro da mesma renderização RSC. */
export const getCachedPainelBootstrap = cache(loadPainelBootstrap);
