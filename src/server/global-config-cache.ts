import { revalidateTag, unstable_cache } from 'next/cache';
import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { getGeolocationPolicy } from '@/modules/locations/server/geolocation-policy-service';

/**
 * Cache compartilhado entre requisições para tabelas globais sem PII (exceção auditada à R-24).
 */
export const GLOBAL_CACHE_TAGS = {
  DELINQUENCY_POLICIES: 'global:delinquency-policies',
  SUPPORT_DEADLINE_CONFIGS: 'global:support-deadline-configs',
  GEOLOCATION_POLICY: 'global:geolocation-policy',
  ACTIVE_PRODUCTS_CATALOG: 'global:active-products-catalog',
  COMODATO_VERSIONS: 'global:comodato-versions',
} as const;

type GlobalCacheTag = (typeof GLOBAL_CACHE_TAGS)[keyof typeof GLOBAL_CACHE_TAGS];

const DEFAULT_REVALIDATE_SECONDS = 120;
const isTestRuntime = () => process.env.VITEST === 'true';

export function invalidateGlobalCacheTag(tag: GlobalCacheTag): void {
  if (!isTestRuntime()) revalidateTag(tag);
}

const DELINQUENCY_POLICY_SELECT = {
  id: true, version: true, blockAfterDays: true, toleranceDays: true, validFrom: true, validTo: true,
} as const;

async function fetchDelinquencyPolicies(tx: TenantTransaction) {
  const rows = await tx.delinquencyPolicy.findMany({ orderBy: { validFrom: 'desc' }, select: DELINQUENCY_POLICY_SELECT });
  return rows.map((row) => ({ ...row, validFromIso: row.validFrom.toISOString(), validToIso: row.validTo?.toISOString() ?? null }));
}

async function fetchDeadlineConfigs(tx: TenantTransaction) {
  const rows = await tx.supportDeadlineConfig.findMany({
    orderBy: { version: 'desc' },
    select: { id: true, version: true, contestationDays: true, minDaysBeforeDue: true, validFrom: true, validTo: true },
  });
  return rows.map((row) => ({ ...row, validFromIso: row.validFrom.toISOString(), validToIso: row.validTo?.toISOString() ?? null }));
}

const fetchActiveProducts = (tx: TenantTransaction) =>
  tx.product.findMany({ where: { deletedAt: null, active: true }, select: { code: true, name: true, isHardware: true }, orderBy: { code: 'asc' } });

const cachedPolicies = unstable_cache(
  () => executeSystemTransaction(fetchDelinquencyPolicies),
  ['global-delinquency-policies'],
  { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [GLOBAL_CACHE_TAGS.DELINQUENCY_POLICIES] },
);

const cachedDeadlines = unstable_cache(
  () => executeSystemTransaction(fetchDeadlineConfigs),
  ['global-support-deadline-configs'],
  { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [GLOBAL_CACHE_TAGS.SUPPORT_DEADLINE_CONFIGS] },
);

const cachedGeoPolicy = unstable_cache(
  () => executeSystemTransaction((tx) => getGeolocationPolicy(tx)),
  ['global-geolocation-policy'],
  { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [GLOBAL_CACHE_TAGS.GEOLOCATION_POLICY] },
);

const cachedProducts = unstable_cache(
  () => executeSystemTransaction(fetchActiveProducts),
  ['global-active-products-summary'],
  { revalidate: DEFAULT_REVALIDATE_SECONDS, tags: [GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG] },
);

export async function getCachedDelinquencyPolicies(txFallback?: TenantTransaction) {
  const rows = isTestRuntime()
    ? await (txFallback ? fetchDelinquencyPolicies(txFallback) : executeSystemTransaction(fetchDelinquencyPolicies))
    : await cachedPolicies();
  return rows.map(({ validFromIso, validToIso, ...rest }) => ({ ...rest, validFrom: new Date(validFromIso), validTo: validToIso ? new Date(validToIso) : null }));
}

export const getCachedSupportDeadlineConfigs = () =>
  isTestRuntime() ? executeSystemTransaction(fetchDeadlineConfigs) : cachedDeadlines();

export const getCachedGeolocationPolicy = () =>
  isTestRuntime() ? executeSystemTransaction((tx) => getGeolocationPolicy(tx)) : cachedGeoPolicy();

export const getCachedActiveProductsSummary = () =>
  isTestRuntime() ? executeSystemTransaction(fetchActiveProducts) : cachedProducts();
