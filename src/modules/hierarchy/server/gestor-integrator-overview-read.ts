import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import { maskDocument } from '@/lib/mask';
import { extractPhoneDdd } from '@/modules/hierarchy/domain/ddd-region-rules';
import {
  extractGpsSummary,
  summarizeAccountContracts,
  type RawSupportAccount,
} from '@/modules/hierarchy/server/support-overview-mapper';
import type { Session } from '@/server/session';

export interface IntegratorConsumerOverviewDto {
  readonly id: string;
  readonly name: string;
  readonly documentMasked: string;
  readonly ddd: string | null;
  readonly licensesOn: number;
  readonly licensesOff: number;
  readonly products: readonly string[];
  readonly equipmentSerials: readonly string[];
  readonly latestChargeAmount: number | null;
  readonly latestChargeStatus: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly addressSnapshot: string | null;
  readonly installedAt: string | null;
}

function mapConsumerAccount(
  account: RawSupportAccount & { readonly document: string | null; readonly phone: string | null },
): IntegratorConsumerOverviewDto {
  const latestCharge = account.charges[0] ?? null;
  return {
    id: account.id,
    name: account.name,
    documentMasked: account.document ? maskDocument(account.document) : '—',
    ddd: extractPhoneDdd(account.phone),
    ...summarizeAccountContracts(account.items),
    latestChargeAmount: latestCharge ? Number(String(latestCharge.totalAmount)) : null,
    latestChargeStatus: latestCharge?.status ?? null,
    ...extractGpsSummary(account.items),
  };
}

/** Visão consolidada de dados, financeiro e licenças dos consumidores finais de um integrador. */
export async function getIntegratorConsumersOverview(
  session: Session,
  integratorId: string,
): Promise<IntegratorConsumerOverviewDto[]> {
  assertAuthorized(session, 'organization:read');

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    const integrator = await tx.organization.findFirst({
      where: { id: integratorId, deletedAt: null },
      select: { id: true, managerId: true },
    });
    if (integrator === null) throw new NotFoundError('Integrador não encontrado.');
    if (session.scope === 'GESTOR' && integrator.managerId !== session.organizationId) {
      throw new ForbiddenError('Integrador fora da sua carteira.');
    }
    if (session.scope === 'INTEGRADOR' && integrator.id !== session.organizationId) {
      throw new ForbiddenError('Acesso negado ao integrador informado.');
    }

    const accounts = await tx.consumerAccount.findMany({
      where: { organizationId: integratorId, deletedAt: null },
      orderBy: { name: 'asc' },
      include: {
        items: { where: { deletedAt: null }, include: { product: { select: { name: true } } } },
        charges: {
          where: { deletedAt: null },
          orderBy: { dueDate: 'desc' },
          take: 1,
          select: { totalAmount: true, status: true },
        },
      },
    });
    return accounts.map(mapConsumerAccount);
  });
}
