import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

/**
 * Leitura do catálogo para o painel de configurações (Sprint B, §6.1).
 * Escopo global: a RLS restringe a leitura aos parceiros com `config:read`.
 */

export async function listCatalog(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const [products, companies, links, prices, participations, policies, comodatoVersions] =
      await Promise.all([
      tx.product.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          licensePrices: { orderBy: { validFrom: 'desc' } },
          hardwareServiceLinks: {
            where: { service: { deletedAt: null } },
            select: {
              serviceId: true,
              kind: true,
              service: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  licensePrices: { orderBy: { validFrom: 'desc' } },
                },
              },
            },
          },
          equipmentInventories: tx.equipmentInventory
            ? {
                orderBy: { createdAt: 'desc' },
                include: {
                  assignedOrg: { select: { id: true, name: true } },
                  currentConsumerAccount: { select: { id: true, name: true } },
                },
              }
            : false,
        },
      }),
      tx.responsibleCompany.findMany({
        where: { deletedAt: null },
        orderBy: { name: 'asc' },
      }),
      tx.productCompanyLink.findMany({
        where: { product: { deletedAt: null }, company: { deletedAt: null } },
        orderBy: { validFrom: 'desc' },
        include: {
          product: { select: { code: true, name: true } },
          company: { select: { name: true } },
        },
      }),
      tx.licensePrice.findMany({
        where: { product: { deletedAt: null } },
        orderBy: { validFrom: 'desc' },
        include: { product: { select: { code: true, name: true } } },
      }),
      tx.productParticipation.findMany({
        where: { product: { deletedAt: null } },
        orderBy: { validFrom: 'desc' },
        include: { product: { select: { code: true, name: true } } },
      }),
      tx.delinquencyPolicy.findMany({ orderBy: { validFrom: 'desc' } }),
      typeof tx.comodatoPriceVersion?.findMany === 'function'
        ? tx.comodatoPriceVersion.findMany({
            orderBy: { version: 'desc' },
            include: { _count: { select: { entries: true } } },
          })
        : Promise.resolve([]),
    ]);

    return {
      products,
      companies,
      links,
      prices,
      participations,
      policies,
      comodatoVersions: comodatoVersions ?? [],
    };
  });
}

export async function listIntegratorOptions(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    return tx.organization.findMany({
      where: { kind: 'PARCEIRA', deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  });
}
