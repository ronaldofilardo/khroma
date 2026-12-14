import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { accountId, productId, serviceId, session } from './equipment-kit-test-fixtures';
import { preloadKitBatchContext } from './kit-batch-preload';
import { createKitEquipmentServices } from './equipment-kit-member-services';
import { createEquipmentRequestsForKitAssets } from './kit-equipment-request-service';

const HW_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02';
const SRV_2 = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeee02';
const NOW = new Date('2026-12-14T14:00:00.000Z');
const prices = [{ validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null }];

const mocks = vi.hoisted(() => ({
  tx: {
    product: { findMany: vi.fn(), findFirst: vi.fn() },
    productServiceLink: { findMany: vi.fn() },
    contractItem: { createManyAndReturn: vi.fn(), create: vi.fn() },
    organization: { findUnique: vi.fn() },
    equipmentRequest: { createMany: vi.fn(), create: vi.fn() },
  },
}));
const asTx = () => mocks.tx as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('kit-batch-preload e escritas em lote (R-50)', () => {
  it('pré-carrega produtos e compatibilidades em exatamente 2 consultas', async () => {
    mocks.tx.product.findMany.mockResolvedValue([
      { id: productId, code: 'HW-1', name: 'Totem', isHardware: true, licensePrices: [] },
      { id: HW_2, code: 'HW-2', name: 'Câmera', isHardware: true, licensePrices: [] },
      { id: serviceId, code: 'SRV-1', name: 'Nuvem', isHardware: false, licensePrices: prices },
      { id: SRV_2, code: 'SRV-2', name: 'LPR', isHardware: false, licensePrices: prices },
    ]);
    mocks.tx.productServiceLink.findMany.mockResolvedValue([
      { hardwareId: productId, serviceId },
      { hardwareId: HW_2, serviceId: SRV_2 },
    ]);

    const ctx = await preloadKitBatchContext(
      asTx(),
      [
        { kind: 'catalog', productId, description: 'Totem 1', serialNumber: 'SN-1', serviceIds: [serviceId] },
        { kind: 'catalogRequest', productId: HW_2, description: 'Câmera 2', quantity: 2, serviceIds: [SRV_2] },
      ],
      [],
    );

    expect(mocks.tx.product.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.tx.productServiceLink.findMany).toHaveBeenCalledTimes(1);
    expect(ctx?.productsById.size).toBe(4);
    expect(ctx?.allowedServicesByHardwareId?.get(productId)?.has(serviceId)).toBe(true);
  });

  it('persiste múltiplos serviços com createManyAndReturn e rejeita hardware como serviço', async () => {
    const ctx = {
      productsById: new Map([
        [productId, { id: productId, code: 'HW-1', name: 'Totem', isHardware: true, licensePrices: prices }],
        [serviceId, { id: serviceId, code: 'SRV-1', name: 'Nuvem', isHardware: false, licensePrices: prices }],
        [SRV_2, { id: SRV_2, code: 'SRV-2', name: 'LPR', isHardware: false, licensePrices: prices }],
      ]),
      allowedServicesByHardwareId: new Map([[productId, new Set([serviceId, SRV_2])]]),
    };
    mocks.tx.contractItem.createManyAndReturn.mockResolvedValue([
      { id: 'ci-1', productId: serviceId },
      { id: 'ci-2', productId: SRV_2 },
    ]);

    const created = await createKitEquipmentServices(asTx(), session, {
      consumerAccountId: accountId,
      kitId: 'kit-1',
      equipment: { id: 'eq-1', productId, productCode: 'HW-1', status: 'DESLIGADO' },
      serviceIds: [serviceId, SRV_2],
      now: NOW,
      batchContext: ctx,
    });

    expect(created).toHaveLength(2);
    expect(mocks.tx.product.findFirst).not.toHaveBeenCalled();
    expect(mocks.tx.productServiceLink.findMany).not.toHaveBeenCalled();
    expect(mocks.tx.contractItem.createManyAndReturn).toHaveBeenCalledTimes(1);

    await expect(
      createKitEquipmentServices(asTx(), session, {
        consumerAccountId: accountId,
        kitId: 'kit-1',
        equipment: { id: 'eq-1', productId, productCode: 'HW-1', status: 'DESLIGADO' },
        serviceIds: [productId],
        now: NOW,
        batchContext: ctx,
      }),
    ).rejects.toThrow('Serviço homologado não encontrado.');
  });

  it('cria solicitações de remessa em lote via equipmentRequest.createMany', async () => {
    mocks.tx.organization.findUnique.mockResolvedValue({
      id: session.organizationId,
      managerId: 'dist-1',
      manager: { id: 'dist-1', name: 'Dist', isDistributor: true },
    });
    mocks.tx.equipmentRequest.createMany.mockResolvedValue({ count: 2 });

    const total = await createEquipmentRequestsForKitAssets(asTx(), session, accountId, 'Kit', [
      { assetId: 'asset-1', productId },
      { assetId: 'asset-2', productId },
    ]);

    expect(total).toBe(2);
    expect(mocks.tx.equipmentRequest.createMany).toHaveBeenCalledTimes(1);
    expect(mocks.tx.equipmentRequest.create).not.toHaveBeenCalled();
  });
});
