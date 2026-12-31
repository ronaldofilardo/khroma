import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_GEOLOCATION_POLICY } from '@/modules/locations/server/geolocation-policy-service';
import {
  GLOBAL_CACHE_TAGS,
  getCachedActiveProductsSummary,
  getCachedDelinquencyPolicies,
  getCachedGeolocationPolicy,
  getCachedSupportDeadlineConfigs,
  invalidateGlobalCacheTag,
} from './global-config-cache';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    delinquencyPolicy: { findMany: vi.fn() },
    supportDeadlineConfig: { findMany: vi.fn() },
    geolocationPolicyConfig: { findFirst: vi.fn() },
    product: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: vi.fn((cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
}));

vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
  unstable_cache: vi.fn((loader: () => unknown) => loader),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('global-config-cache', () => {
  it('expõe tags estáveis apenas para tabelas globais sem PII', () => {
    expect(Object.values(GLOBAL_CACHE_TAGS)).toEqual([
      'global:legal-vigent-versions',
      'global:delinquency-policies',
      'global:support-deadline-configs',
      'global:geolocation-policy',
      'global:active-products-catalog',
      'global:comodato-versions',
    ]);
  });

  it('invalidateGlobalCacheTag é no-op seguro em ambiente de teste', () => {
    expect(() => invalidateGlobalCacheTag(GLOBAL_CACHE_TAGS.GEOLOCATION_POLICY)).not.toThrow();
  });

  it('carrega políticas de inadimplência via transação de sistema', async () => {
    const validFrom = new Date('2026-01-01T00:00:00.000Z');
    mockTx.delinquencyPolicy.findMany.mockResolvedValueOnce([
      { id: 'p-1', version: 1, blockAfterDays: 15, toleranceDays: 0, validFrom, validTo: null },
    ]);
    const rows = await getCachedDelinquencyPolicies();
    expect(rows[0]!.id).toBe('p-1');
    expect(rows[0]!.validFrom).toBeInstanceOf(Date);
    expect(rows[0]!.validTo).toBeNull();
  });

  it('carrega prazos de fechamento com datas serializadas em ISO', async () => {
    const validFrom = new Date('2026-01-01T00:00:00.000Z');
    mockTx.supportDeadlineConfig.findMany.mockResolvedValueOnce([
      { id: 'd-1', version: 2, contestationDays: 5, minDaysBeforeDue: 3, validFrom, validTo: null },
    ]);
    const rows = await getCachedSupportDeadlineConfigs();
    expect(rows[0]?.validFromIso).toBe('2026-01-01T00:00:00.000Z');
    expect(rows[0]?.validToIso).toBeNull();
  });

  it('retorna política de geolocalização padrão quando tabela está vazia', async () => {
    mockTx.geolocationPolicyConfig.findFirst.mockResolvedValueOnce(null);
    expect(await getCachedGeolocationPolicy()).toEqual(DEFAULT_GEOLOCATION_POLICY);
  });

  it('carrega resumo de produtos ativos sem campos de tenant', async () => {
    const sample = [{ code: 'CAM-1', name: 'Câmera', isHardware: true }];
    mockTx.product.findMany.mockResolvedValueOnce(sample);
    expect(await getCachedActiveProductsSummary()).toEqual(sample);
  });
});
