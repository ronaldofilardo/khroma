import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { getCachedGlobalCatalogSlice } from '@/server/catalog-cache';
import type { Session } from '@/server/session';

/**
 * Leitura do catálogo para o painel de configurações (Sprint B, §6.1).
 * Coleções globais sem PII vêm do cache compartilhado; tabelas exclusivas
 * do SUPORTE (Fornecedor, vínculos de repasse, participações) ficam sob RLS.
 */

export async function listCatalog(session: Session) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const [catalogSlice, companies, links, participations] = await Promise.all([
      getCachedGlobalCatalogSlice(tx),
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
      tx.productParticipation.findMany({
        where: { product: { deletedAt: null } },
        orderBy: { validFrom: 'desc' },
        include: { product: { select: { code: true, name: true } } },
      }),
    ]);

    return {
      products: catalogSlice.products,
      companies,
      links,
      prices: catalogSlice.prices,
      participations,
      policies: catalogSlice.policies,
      comodatoVersions: catalogSlice.comodatoVersions,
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
