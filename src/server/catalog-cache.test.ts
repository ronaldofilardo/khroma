import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import {
  rehydrateCatalogSlice,
  rehydratePartnerProducts,
  serializeCatalogSlice,
  serializePartnerProducts,
} from './catalog-cache-codec';
import { getCachedPartnerProducts } from './catalog-cache';

const { mockTx } = vi.hoisted(() => ({
  mockTx: { product: { findMany: vi.fn() } },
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

describe('catalog-cache-codec e catalog-cache', () => {
  it('serializa e reidrata slice global restaurando Dates e hidratando licensePrices', () => {
    const validFrom = new Date('2026-01-01T00:00:00.000Z');
    const raw = {
      products: [{
        id: 'p-1', code: 'CAM-1', name: 'Câmera', description: null, active: true,
        isHardware: true, hasComodato: false, comodatoMonths: null, equipmentPrice: '150.00',
        hardwareServiceLinks: [{ serviceId: 's-1', kind: 'OBRIGATORIO' as const, service: { id: 's-1', code: 'SRV-1', name: 'Nuvem' } }],
      }],
      prices: [
        { id: 'pr-1', productId: 'p-1', termMonths: 24, amount: '49.90', validFrom, validTo: null, product: { code: 'CAM-1', name: 'Câmera' } },
        { id: 'pr-2', productId: 's-1', termMonths: 24, amount: '19.90', validFrom, validTo: null, product: { code: 'SRV-1', name: 'Nuvem' } },
      ],
      policies: [{ id: 'pol-1', version: 1, blockAfterDays: 15, toleranceDays: 0, validFrom, validTo: null }],
      comodatoVersions: [{ id: 'cv-1', version: 1, effectiveFrom: validFrom, validTo: null, notes: null, _count: { entries: 2 } }],
    };

    const rehydrated = rehydrateCatalogSlice(JSON.parse(JSON.stringify(serializeCatalogSlice(raw))));

    const [firstPrice] = rehydrated.prices;
    const [firstPolicy] = rehydrated.policies;
    const [firstVersion] = rehydrated.comodatoVersions;
    const [firstProduct] = rehydrated.products;
    expect(firstPrice!.validFrom).toBeInstanceOf(Date);
    expect(firstPolicy!.validFrom).toBeInstanceOf(Date);
    expect(firstVersion!.effectiveFrom).toBeInstanceOf(Date);
    expect(firstProduct!.licensePrices).toHaveLength(1);
    expect(firstProduct!.hardwareServiceLinks[0]!.service!.licensePrices).toHaveLength(1);
  });

  it('serializa e reidrata produtos de parceiros preservando Dates aninhadas', () => {
    const validFrom = new Date('2026-02-01T00:00:00.000Z');
    const serialized = serializePartnerProducts([{
      id: 'p-1', code: 'CAM-1', name: 'Câmera', isHardware: true, hasComodato: true,
      licensePrices: [{ amount: '99.00', validFrom, validTo: null }],
      hardwareServiceLinks: [{
        kind: 'OPCIONAL' as const,
        service: { id: 's-1', code: 'SRV-1', name: 'Analytics', active: true, licensePrices: [{ amount: '10.00', validFrom, validTo: null }] },
      }],
    }]);

    const [firstProduct] = rehydratePartnerProducts(JSON.parse(JSON.stringify(serialized)));

    expect(firstProduct!.licensePrices[0]!.validFrom).toBeInstanceOf(Date);
    expect(firstProduct!.hardwareServiceLinks[0]!.service.licensePrices[0]!.validFrom).toBeInstanceOf(Date);
  });

  it('suporta mocks enxutos sem arrays aninhados', () => {
    const rehydrated = rehydratePartnerProducts(serializePartnerProducts([{ id: 'p-1', code: 'TOT01', name: 'Totem' }]));
    expect(rehydrated).toEqual([{
      id: 'p-1', code: 'TOT01', name: 'Totem', description: null, isHardware: false, hasComodato: false,
      licensePrices: [], hardwareServiceLinks: [],
    }]);
  });

  it('filtra crmPriceOnly e hardwareOnly sem mutar lista', async () => {
    const rows = [
      { id: 'p-1', code: 'CAM-1', name: 'Câmera', isHardware: true },
      { id: 'p-2', code: CRM_APP_SERVICE_CODE, name: 'App CRM', isHardware: false },
    ];
    mockTx.product.findMany.mockResolvedValueOnce(rows).mockResolvedValueOnce(rows);

    const crmOnly = await getCachedPartnerProducts({ crmPriceOnly: true });
    const hwOnly = await getCachedPartnerProducts({ hardwareOnly: true });

    expect(crmOnly.map((prod) => prod.code)).toEqual([CRM_APP_SERVICE_CODE]);
    expect(hwOnly.map((prod) => prod.code)).toEqual(['CAM-1']);
  });
});
