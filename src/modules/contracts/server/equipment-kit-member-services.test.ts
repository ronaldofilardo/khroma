import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Decimal } from '@prisma/client/runtime/library';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { createKitEquipmentServices } from './equipment-kit-member-services';

const ACC = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const KIT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const HW_1 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SRV_X = '11111111-1111-4111-8111-111111111111';
const SRV_Y = '22222222-2222-4222-8222-222222222222';
const NOW = new Date('2026-12-10T18:00:00Z');
const priceList = [{ amount: new Decimal('50.00'), validFrom: new Date('2026-01-01'), validTo: null }];

const session: Session = {
  sessionId: 'sess-1', userId: 'int-1', email: 'int@khroma.test', role: 'INTEGRADOR',
  organizationId: 'org-1', scope: scopeFromRole('INTEGRADOR'), expiresAt: new Date('2027-01-01T00:00:00Z'),
};

const mocks = vi.hoisted(() => ({
  tx: {
    productServiceLink: { findMany: vi.fn() },
    product: { findFirst: vi.fn() },
    contractItem: { create: vi.fn() },
  },
}));
const asTx = () => mocks.tx as unknown as TenantTransaction;

const linksByKind: Record<string, { serviceId: string }[]> = {
  OBRIGATORIO: [],
  ALL: [{ serviceId: SRV_X }, { serviceId: SRV_Y }],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.tx.productServiceLink.findMany.mockImplementation((args: { where?: { kind?: string } }) =>
    Promise.resolve(linksByKind[args.where?.kind ?? 'ALL'] ?? []),
  );
  mocks.tx.contractItem.create.mockImplementation((args: { data: { parentItemId: string } }) =>
    Promise.resolve({ id: `child-${args.data.parentItemId}` }),
  );
});

describe('createKitEquipmentServices', () => {
  it('vincula X+Y na Câmera 1 e somente X na Câmera 2 com parentItemId distintos', async () => {
    mocks.tx.product.findFirst
      .mockResolvedValueOnce({ id: SRV_X, code: 'SRV-X', name: 'Gravação Nuvem', licensePrices: priceList })
      .mockResolvedValueOnce({ id: SRV_Y, code: 'SRV-Y', name: 'Analítico LPR', licensePrices: priceList })
      .mockResolvedValueOnce({ id: SRV_X, code: 'SRV-X', name: 'Gravação Nuvem', licensePrices: priceList });

    const cam1Services = await createKitEquipmentServices(asTx(), session, {
      consumerAccountId: ACC, kitId: KIT, serviceIds: [SRV_X, SRV_Y], now: NOW,
      equipment: { id: 'cam-1', productId: HW_1, productCode: 'CAM', status: 'DESLIGADO' },
    });
    const cam2Services = await createKitEquipmentServices(asTx(), session, {
      consumerAccountId: ACC, kitId: KIT, serviceIds: [SRV_X], now: NOW,
      equipment: { id: 'cam-2', productId: HW_1, productCode: 'CAM', status: 'DESLIGADO' },
    });

    expect(cam1Services).toHaveLength(2);
    expect(cam2Services).toHaveLength(1);
    expect(mocks.tx.contractItem.create).toHaveBeenNthCalledWith(1, expect.objectContaining({
      data: expect.objectContaining({ parentItemId: 'cam-1', equipmentKitId: KIT, description: 'Gravação Nuvem' }),
    }));
    expect(mocks.tx.contractItem.create).toHaveBeenNthCalledWith(3, expect.objectContaining({
      data: expect.objectContaining({ parentItemId: 'cam-2', equipmentKitId: KIT, description: 'Gravação Nuvem' }),
    }));
  });

  it('rejeita serviço não homologado para o modelo do equipamento no kit', async () => {
    mocks.tx.productServiceLink.findMany.mockResolvedValue([{ serviceId: SRV_X }]);
    mocks.tx.product.findFirst.mockResolvedValueOnce({
      id: SRV_Y, code: 'SRV-Y', name: 'Analítico LPR', licensePrices: priceList,
    });

    await expect(
      createKitEquipmentServices(asTx(), session, {
        consumerAccountId: ACC, kitId: KIT, serviceIds: [SRV_Y], now: NOW,
        equipment: { id: 'cam-1', productId: HW_1, productCode: 'CAM', status: 'DESLIGADO' },
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(mocks.tx.contractItem.create).not.toHaveBeenCalled();
  });

  it('inclui automaticamente todos os serviços básicos mesmo sem IDs enviados pelo integrador', async () => {
    const requiredServices = new Set([SRV_X, SRV_Y]);
    const context = {
      productsById: new Map([
        [SRV_X, { id: SRV_X, code: 'KMS-0104', name: 'Vigilância Colaborativa', isHardware: false, licensePrices: priceList }],
        [SRV_Y, { id: SRV_Y, code: 'KMS-0102', name: 'Portaria Inteligente', isHardware: false, licensePrices: priceList }],
      ]),
      allowedServicesByHardwareId: new Map([[HW_1, requiredServices]]),
      requiredServiceIdsByHardwareId: new Map([[HW_1, requiredServices]]),
    };

    const created = await createKitEquipmentServices(asTx(), session, {
      consumerAccountId: ACC,
      kitId: KIT,
      equipment: { id: 'cam-basic', productId: HW_1, productCode: 'CAM', status: 'DESLIGADO' },
      serviceIds: [],
      now: NOW,
      batchContext: context,
    });

    expect(created).toHaveLength(2);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledTimes(2);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ parentItemId: 'cam-basic', productId: SRV_X }),
    }));
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ parentItemId: 'cam-basic', productId: SRV_Y }),
    }));
  });
});
