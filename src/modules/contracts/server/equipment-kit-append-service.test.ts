import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { appendToEquipmentKit } from './equipment-kit-append-service';

const mocks = vi.hoisted(() => {
  const model = () => ({ findFirst: vi.fn(), findMany: vi.fn() });
  return {
    tx: { equipmentKit: model(), contractItem: model() },
    recordAudit: vi.fn(),
    lockConsumerAccount: vi.fn(),
    reconcileCrm: vi.fn(),
    createEntry: vi.fn(),
    createSharedServices: vi.fn(),
  };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, cb: (tx: unknown) => Promise<unknown>) => cb(mocks.tx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('./consumer-crm-service', () => ({
  lockConsumerAccount: mocks.lockConsumerAccount,
  reconcileConsumerAccountCrmService: mocks.reconcileCrm,
}));
vi.mock('./equipment-kit-item-service', () => ({ createKitEquipmentEntry: mocks.createEntry }));
vi.mock('./kit-equipment-request-service', () => ({ expandKitMembers: vi.fn((entries: unknown[]) => entries) }));
vi.mock('./equipment-kit-shared-services', () => ({ createKitSharedServices: mocks.createSharedServices }));

const ACC = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const KIT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const HW = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SVC_OLD = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const SVC_NEW = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

const session: Session = {
  sessionId: 'sess-1', userId: 'int-1', organizationId: 'org-1', role: 'INTEGRADOR',
  scope: 'INTEGRADOR', email: 'int@khroma.test', expiresAt: new Date('2027-01-01T00:00:00Z'),
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.tx.equipmentKit.findFirst.mockResolvedValue({ id: KIT, name: 'Kit portaria' });
  mocks.tx.contractItem.findMany.mockResolvedValue([
    { productId: HW, isThirdPartyHardware: false, product: { isHardware: true } },
    { productId: SVC_OLD, isThirdPartyHardware: false, product: { isHardware: false } },
  ]);
  mocks.createEntry.mockResolvedValue({ id: 'asset-new', productId: HW, productCode: 'TOT', status: 'DESLIGADO' });
  mocks.createSharedServices.mockResolvedValue([{ id: 'svc-item', productId: SVC_NEW, productCode: 'SRV', status: 'DESLIGADO' }]);
});

describe('appendToEquipmentKit', () => {
  it('adiciona equipamento e serviço ao kit existente sem disparar pedido automático', async () => {
    const result = await appendToEquipmentKit(session, {
      consumerAccountId: ACC,
      kitId: KIT,
      items: [{ kind: 'catalogRequest', productId: HW, description: 'Totem 2', quantity: 1 }],
      serviceIds: [SVC_NEW],
    });

    expect(result.kit.id).toBe(KIT);
    expect(result.members).toHaveLength(1);
    expect(mocks.createSharedServices).toHaveBeenCalledWith(expect.anything(), session, expect.objectContaining({
      kitId: KIT, hardwareProductIds: [HW], serviceIds: [SVC_NEW],
    }));
    expect(mocks.recordAudit).toHaveBeenCalledWith(expect.anything(), 'int-1', 'org-1', expect.objectContaining({
      action: 'APPEND_EQUIPMENT_KIT', entityId: KIT,
    }));
  });

  it('permite adicionar apenas novo serviço usando o hardware já existente no kit', async () => {
    await appendToEquipmentKit(session, { consumerAccountId: ACC, kitId: KIT, items: [], serviceIds: [SVC_NEW] });

    expect(mocks.createEntry).not.toHaveBeenCalled();
    expect(mocks.createSharedServices).toHaveBeenCalledWith(expect.anything(), session, expect.objectContaining({
      hardwareProductIds: [HW], serviceIds: [SVC_NEW],
    }));
  });

  it('bloqueia quando soma de hardwares existentes e novos ultrapassa 20 unidades', async () => {
    const nineteenExisting = Array.from({ length: 19 }, () => ({ productId: null, isThirdPartyHardware: true, product: null }));
    mocks.tx.contractItem.findMany.mockResolvedValueOnce(nineteenExisting);

    await expect(
      appendToEquipmentKit(session, {
        consumerAccountId: ACC,
        kitId: KIT,
        items: [
          { kind: 'catalogRequest', productId: HW, description: 'Cam 1', quantity: 1 },
          { kind: 'catalogRequest', productId: HW, description: 'Cam 2', quantity: 1 },
        ],
        serviceIds: [],
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('recusa serviço duplicado, chamada vazia ou kit de outro integrador', async () => {
    await expect(appendToEquipmentKit(session, { consumerAccountId: ACC, kitId: KIT, items: [], serviceIds: [SVC_OLD] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(appendToEquipmentKit(session, { consumerAccountId: ACC, kitId: KIT, items: [], serviceIds: [] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    mocks.tx.equipmentKit.findFirst.mockResolvedValue(null);
    await expect(appendToEquipmentKit(session, { consumerAccountId: ACC, kitId: KIT, items: [], serviceIds: [SVC_NEW] })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
