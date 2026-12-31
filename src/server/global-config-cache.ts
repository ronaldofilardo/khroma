import { revalidateTag, unstable_cache } from 'next/cache';
import { executeSystemTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { getGeolocationPolicy } from '@/modules/locations/server/geolocation-policy-service';

/**
 * Cache compartilhado entre requisições para tabelas globais sem PII.
 *
 * Exceção explícita e auditada à R-24 (leitura somente leitura via `executeSystemTransaction`):
 * - NUNCA incluir tabelas multi-tenant ou restritas por papel (`ddd_routes`,
 *   `responsible_companies`, `product_company_links`, `product_participations`).
 * - Sempre validar `assertAuthorized` (e aceite vigente quando aplicável) antes de chamar.
 */

export const GLOBAL_CACHE_TAGS = {
  LEGAL_VIGENT_VERSIONS: 'global:legal-vigent-versions',
  DELINQUENCY_POLICIES: 'global:delinquency-policies',
  SUPPORT_DEADLINE_CONFIGS: 'global:support-deadline-configs',
  GEOLOCATION_POLICY: 'global:geolocation-policy',
  ACTIVE_PRODUCTS_CATALOG: 'global:active-products-catalog',
  COMODATO_VERSIONS: 'global:comodato-versions',
} as const;

export type GlobalCacheTag = (typeof GLOBAL_CACHE_TAGS)[keyof typeof GLOBAL_CACHE_TAGS];

const DEFAULT_REVALIDATE_SECONDS = 120;

function isTestRuntime(): boolean {
  return process.env.VITEST === 'true';
}

function cachedQuery<T>(
  keyParts: readonly string[],
  tag: GlobalCacheTag,
  loader: () => Promise<T>,
): Promise<T> {
  if (isTestRuntime()) return loader();
  return unstable_cache(loader, [...keyParts], {
    revalidate: DEFAULT_REVALIDATE_SECONDS,
    tags: [tag],
  })();
}

/** Invalida uma tag do cache global após mutações administrativas do SUPORTE. */
export function invalidateGlobalCacheTag(tag: GlobalCacheTag): void {
  if (isTestRuntime()) return;
  revalidateTag(tag);
}

const DELINQUENCY_POLICY_SELECT = {
  id: true, version: true, blockAfterDays: true, toleranceDays: true, validFrom: true, validTo: true,
} as const;

async function fetchDelinquencyPoliciesSerialized(tx: TenantTransaction) {
  const rows = await tx.delinquencyPolicy.findMany({ orderBy: { validFrom: 'desc' }, select: DELINQUENCY_POLICY_SELECT });
  return rows.map((row) => ({
    ...row,
    validFromIso: row.validFrom.toISOString(),
    validToIso: row.validTo ? row.validTo.toISOString() : null,
  }));
}

export async function getCachedDelinquencyPolicies(txFallback?: TenantTransaction) {
  const rows = await cachedQuery(
    ['global-delinquency-policies'],
    GLOBAL_CACHE_TAGS.DELINQUENCY_POLICIES,
    () => (isTestRuntime() && txFallback ? fetchDelinquencyPoliciesSerialized(txFallback) : executeSystemTransaction(fetchDelinquencyPoliciesSerialized)),
  );
  return rows.map(({ validFromIso, validToIso, ...rest }) => ({
    ...rest,
    validFrom: new Date(validFromIso),
    validTo: validToIso ? new Date(validToIso) : null,
  }));
}

export async function getCachedSupportDeadlineConfigs() {
  return cachedQuery(['global-support-deadline-configs'], GLOBAL_CACHE_TAGS.SUPPORT_DEADLINE_CONFIGS, async () => {
    const rows = await executeSystemTransaction((tx) =>
      tx.supportDeadlineConfig.findMany({
        orderBy: { version: 'desc' },
        select: { id: true, version: true, contestationDays: true, minDaysBeforeDue: true, validFrom: true, validTo: true },
      }),
    );
    return rows.map((row) => ({
      ...row,
      validFromIso: row.validFrom.toISOString(),
      validToIso: row.validTo ? row.validTo.toISOString() : null,
    }));
  });
}

export async function getCachedGeolocationPolicy() {
  return cachedQuery(['global-geolocation-policy'], GLOBAL_CACHE_TAGS.GEOLOCATION_POLICY, () =>
    executeSystemTransaction((tx) => getGeolocationPolicy(tx)),
  );
}

export async function getCachedActiveProductsSummary() {
  return cachedQuery(['global-active-products-summary'], GLOBAL_CACHE_TAGS.ACTIVE_PRODUCTS_CATALOG, () =>
    executeSystemTransaction((tx) =>
      tx.product.findMany({
        where: { deletedAt: null, active: true },
        select: { code: true, name: true, isHardware: true },
        orderBy: { code: 'asc' },
      }),
    ),
  );
}
