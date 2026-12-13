import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { maskDocument } from '@/lib/mask';

export type PortfolioConsumerDto = {
  readonly id: string;
  readonly name: string;
  readonly documentMasked: string;
  readonly phone: string | null;
  readonly cep: string | null;
  readonly addressNumber: string | null;
  readonly integratorName: string;
  readonly integratorId: string;
  readonly activeContractsCount: number;
  readonly equipmentSerials: readonly string[];
  readonly latestChargeStatus: string | null;
};

export async function listGestorPortfolioConsumers(
  session: Session,
  filters?: { readonly integratorId?: string; readonly search?: string },
) {
  assertAuthorized(session, 'conta:read');

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const integrators = await tx.organization.findMany({
      where: { managerId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    const allowedIds = integrators.map((integ) => integ.id);
    if (filters?.integratorId && !allowedIds.includes(filters.integratorId)) {
      throw new ForbiddenError('Integrador fora da sua carteira.');
    }
    if (allowedIds.length === 0) return { consumers: [], integrators: [] };

    const targetOrgIds = filters?.integratorId ? [filters.integratorId] : allowedIds;

    const integratorMap = new Map(integrators.map((integ) => [integ.id, integ.name]));

    const records = await tx.consumerAccount.findMany({
      where: {
        organizationId: { in: targetOrgIds },
        deletedAt: null,
        ...(filters?.search
          ? { name: { contains: filters.search.trim(), mode: 'insensitive' } }
          : {}),
      },
      orderBy: { name: 'asc' },
      include: {
        items: {
          where: { deletedAt: null },
          select: { id: true, serialNumber: true },
        },
        charges: {
          where: { deletedAt: null },
          select: { id: true, status: true },
          orderBy: { dueDate: 'desc' },
          take: 1,
        },
      },
    });

    const consumers: PortfolioConsumerDto[] = records.map((record) => ({
      id: record.id,
      name: record.name,
      documentMasked: record.document ? maskDocument(record.document) : '—',
      phone: record.phone,
      cep: record.cep,
      addressNumber: record.addressNumber,
      integratorName: integratorMap.get(record.organizationId) ?? 'Integrador',
      integratorId: record.organizationId,
      activeContractsCount: record.items.length,
      equipmentSerials: record.items.map((contract) => contract.serialNumber).filter(Boolean) as string[],
      latestChargeStatus: record.charges[0]?.status ?? null,
    }));

    return { consumers, integrators };
  });
}
