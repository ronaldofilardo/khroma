import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { createEquipmentCombo } from './equipment-combo-service';
import { replaceComboEquipment } from './equipment-replacement-service';
import { createComboEquipmentEntry } from './equipment-combo-item-service';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';

const mocks = vi.hoisted(() => {
  const model = () => ({
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  });
  const tx = {
    $queryRaw: vi.fn(),
    consumerAccount: model(),
    equipmentCombo: model(),
    contractItem: model(),
    equipmentInventory: model(),
    product: model(),
  };
  return { tx, recordAudit: vi.fn() };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (_session: Session, _permission: string, callback: (tx: unknown) => Promise<unknown>) =>
      callback(mocks.tx),
  ),
}));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('./consumer-crm-service', () => ({
  lockConsumerAccount: vi.fn(),
  reconcileConsumerAccountCrmService: vi.fn(),
}));
vi.mock('./equipment-combo-item-service', () => ({
  createComboEquipmentEntry: vi.fn(),
}));

const session: Session = {
  sessionId: 'session-test',
  userId: 'integrator-1',
  organizationId: 'org-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  email: 'integrator@example.com',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

const accountId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const productId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const serviceId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const comboId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const oldItemId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: accountId });
  mocks.tx.equipmentCombo.create.mockResolvedValue({ id: comboId, name: 'Combo portaria' });
  mocks.tx.contractItem.findFirst.mockResolvedValue({
    id: oldItemId,
    status: 'LIGADO',
    serialNumber: 'OLD-SN',
    equipmentComboId: comboId,
    replacedByItemId: null,
    product: { isHardware: true },
  });
  mocks.tx.contractItem.create.mockResolvedValue({ id: 'new-item' });
  vi.mocked(createComboEquipmentEntry).mockResolvedValue({
    id: 'replacement-item',
    productId,
    productCode: 'HW-1',
    status: 'LIGADO',
  });
});

describe('equipment combos', () => {
  it('creates multiple equipment members under one persistent combo', async () => {
    const result = await createEquipmentCombo(session, {
      consumerAccountId: accountId,
      name: 'Combo portaria',
      items: [
        {
          kind: 'catalog',
          productId,
          description: 'Totem portaria',
          serialNumber: 'SN-1',
          status: 'LIGADO',
        },
        {
          kind: 'catalog',
          productId,
          description: 'Câmera lateral',
          serialNumber: 'SN-2',
          status: 'LIGADO',
        },
      ],
      serviceIds: [],
    });

    expect(result.combo.id).toBe(comboId);
    expect(result.members).toHaveLength(2);
    expect(createComboEquipmentEntry).toHaveBeenCalledTimes(2);
    expect(createComboEquipmentEntry).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      session,
      accountId,
      comboId,
      expect.objectContaining({ serialNumber: 'SN-1' }),
      expect.any(Date),
    );
    expect(lockConsumerAccount).toHaveBeenCalledWith(expect.anything(), accountId);
    expect(reconcileConsumerAccountCrmService).toHaveBeenCalledWith(
      expect.anything(),
      session,
      accountId,
      expect.any(Date),
    );
  });

  it('replaces one member, preserving the combo and linking the history', async () => {
    const result = await replaceComboEquipment(session, {
      consumerAccountId: accountId,
      oldItemId,
      replacement: {
        kind: 'catalog',
        productId,
        description: 'Totem substituto',
        serialNumber: 'NEW-SN',
        status: 'LIGADO',
      },
    });

    expect(result.id).toBe('replacement-item');
    expect(mocks.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: oldItemId },
      data: { status: 'DESLIGADO', disabledAt: expect.any(Date) },
    });
    expect(mocks.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: oldItemId },
      data: { replacedByItemId: 'replacement-item' },
    });
    expect(createComboEquipmentEntry).toHaveBeenCalledWith(
      expect.anything(),
      session,
      accountId,
      comboId,
      expect.objectContaining({ serialNumber: 'NEW-SN' }),
      expect.any(Date),
    );
    expect(reconcileConsumerAccountCrmService).toHaveBeenCalled();
  });

  it('creates a shared service once at combo level for multiple equipment members', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId,
      code: 'SVC-1',
      name: 'Monitoramento',
      licensePrices: [
        { validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 },
      ],
    });

    const result = await createEquipmentCombo(session, {
      consumerAccountId: accountId,
      name: 'Combo portaria',
      items: [
        {
          kind: 'catalog',
          productId,
          description: 'Totem portaria',
          serialNumber: 'SN-1',
        },
        {
          kind: 'catalog',
          productId,
          description: 'Câmera lateral',
          serialNumber: 'SN-2',
        },
      ],
      serviceIds: [serviceId],
    });

    expect(result.members).toHaveLength(2);
    expect(result.services).toHaveLength(1);
    expect(mocks.tx.product.findFirst).toHaveBeenCalledTimes(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledTimes(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: serviceId,
        equipmentComboId: comboId,
        status: 'LIGADO',
      }),
    });
  });

  it('rejects duplicate services in a combo', async () => {
    await expect(
      createEquipmentCombo(session, {
        consumerAccountId: accountId,
        name: 'Combo portaria',
        items: [
          {
            kind: 'catalog',
            productId,
            description: 'Totem portaria',
            serialNumber: 'SN-1',
          },
        ],
        serviceIds: [serviceId, serviceId],
      }),
    ).rejects.toThrow('Dados inválidos para o combo.');

    expect(lockConsumerAccount).not.toHaveBeenCalled();
  });

  it('does not allow the system-managed CRM service to be selected', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId,
      code: 'KMS-0101',
      name: 'Licença CRM',
      licensePrices: [],
    });

    await expect(
      createEquipmentCombo(session, {
        consumerAccountId: accountId,
        name: 'Combo portaria',
        items: [
          {
            kind: 'catalog',
            productId,
            description: 'Totem portaria',
            serialNumber: 'SN-1',
          },
        ],
        serviceIds: [serviceId],
      }),
    ).rejects.toThrow('Serviço homologado não encontrado.');

    expect(mocks.tx.contractItem.create).not.toHaveBeenCalled();
  });
});
