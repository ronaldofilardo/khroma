import { unstable_cache } from 'next/cache';
import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { GLOBAL_CACHE_TAGS } from '@/server/global-config-cache';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { CATALOG_PRODUCT_SELECT } from '@/modules/contracts/server/integrator-panel-selects';
import {
  rehydrateCatalogSlice,
  rehydratePartnerProducts,
  serializeCatalogSlice,
  serializePartnerProducts,
} from './catalog-cache-codec';

/**
 * Cache global somente-leitura para catálogo comum e políticas sem PII.
 *
 * Exceção explícita à R-24: NUNCA incluir `responsible_companies`,
 * `product_company_links` ou `product_participations`.
 * Sempre chamar após `assertAuthorized` e verificação de aceite vigente.
 */
const CATALOG_REVALIDATE_SECONDS = 120;

const CATALOG_SLICE_PRODUCT_SELECT = {
  id: true, code: true, name: true, description: true, active: true,
  isHardware: true, hasComodato: true, comodatoMonths: true, equipmentPrice: true,
  hardwareServiceLinks: {
    where: { service: { deletedAt: null } },
    select: { serviceId: true, kind: true, service: { select: { id: true, code: true, name: true } } },
  },
} as const;

const CATALOG_SLICE_PRICE_SELECT = {
  id: true, productId: true, termMonths: true, amount: true, validFrom: true, validTo: true,
  product: { select: { code: true, name: true } },
} as const;

const CATALOG_SLICE_POLICY_SELECT = {
  id: true, version: true, blockAfterDays: true, toleranceDays: true, validFrom: true, validTo: true,
} as const;

const CATALOG_SLICE_COMODATO_SELECT = {
  id: true, version: true, effectiveFrom: true, validTo: true, notes: true,
  _count: { select: { entries: true } },
} as const;

async function fetchCatalogSliceInTx(tx: TenantTransaction) {
  const [products, prices, policies, comodatoVersions] = await Promise.all([
    tx.product.findMany({ where: { deletedAt: null }, orderBy: { name: 'asc' }, select: CATALOG_SLICE_PRODUCT_SELECT }),
    tx.licensePrice.findMany({ where: { product: { deletedAt: null } }, orderBy: { validFrom: 'desc' }, select: CATALOG_SLICE_PRICE_SELECT }),
    tx.delinquencyPolicy.findMany({ orderBy: { validFrom: 'desc' }, select: CATALOG_SLICE_POLICY_SELECT }),
    typeof tx.comodatoPriceVersion?.findMany === 'function'
      ? tx.comodatoPriceVersion.findMany({ orderBy: { version: 'desc' }, select: CATALOG_SLICE_COMODATO_SELECT })
      : Promise.resolve([]),
  ]);
  return serializeCatalogSlice({ products, prices, policies, comodatoVersions: comodatoVersions ?? [] });
}

const loadCachedCatalogSlice = unstable_cache(
  () => executeSystemTransaction((tx) => fetchCatalogSliceInTx(tx)),
  ['global-catalog-slice'],
  {
    revalidate: CATALOG_REVALIDATE_SECONDS,
    tags: [
      GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG,
      GLOBAL_CACHE_TAGS.DELINQUENCY_POLICIES,
      GLOBAL_CACHE_TAGS.COMODATO_VERSIONS,
    ],
  },
);

export async function getCachedGlobalCatalogSlice(txFallback?: TenantTransaction) {
  const serialized =
    process.env.VITEST === 'true'
      ? await (txFallback ? fetchCatalogSliceInTx(txFallback) : executeSystemTransaction(fetchCatalogSliceInTx))
      : await loadCachedCatalogSlice();
  return rehydrateCatalogSlice(serialized);
}

async function fetchPartnerProductsInTx(tx: TenantTransaction) {
  const rows = await tx.product.findMany({
    where: { deletedAt: null, active: true },
    orderBy: { name: 'asc' },
    select: CATALOG_PRODUCT_SELECT,
    take: 200,
  });
  return serializePartnerProducts(rows);
}

const loadCachedPartnerProducts = unstable_cache(
  () => executeSystemTransaction((tx) => fetchPartnerProductsInTx(tx)),
  ['global-partner-products'],
  { revalidate: CATALOG_REVALIDATE_SECONDS, tags: [GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG] },
);

export type PartnerProductsOptions = {
  readonly crmPriceOnly?: boolean;
  readonly hardwareOnly?: boolean;
};

export async function getCachedPartnerProducts(
  options?: PartnerProductsOptions,
  txFallback?: TenantTransaction,
) {
  const serialized =
    process.env.VITEST === 'true'
      ? await (txFallback ? fetchPartnerProductsInTx(txFallback) : executeSystemTransaction(fetchPartnerProductsInTx))
      : await loadCachedPartnerProducts();
  const rehydrated = rehydratePartnerProducts(serialized);
  if (options?.crmPriceOnly) {
    return rehydrated.filter((prod) => prod.code === CRM_APP_SERVICE_CODE).slice(0, 1);
  }
  if (options?.hardwareOnly) {
    return rehydrated.filter((prod) => prod.isHardware);
  }
  return rehydrated;
}
