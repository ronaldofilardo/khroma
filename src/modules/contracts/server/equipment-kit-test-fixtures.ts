import { vi } from 'vitest';
import type { Session } from '@/server/session';

const hoistedMocks = vi.hoisted(() => {
  const model = () => ({
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  });
  return {
    tx: {
      $queryRaw: vi.fn(),
      consumerAccount: model(),
      equipmentKit: model(),
      contractItem: model(),
      equipmentInventory: model(),
      product: model(),
      productServiceLink: model(),
    },
    recordAudit: vi.fn(),
    lockConsumerAccount: vi.fn(),
    reconcileConsumerAccountCrmService: vi.fn(),
    createKitEquipmentEntry: vi.fn(),
  };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (_session: Session, _permission: string, callback: (tx: unknown) => Promise<unknown>) =>
      callback(hoistedMocks.tx),
  ),
}));
vi.mock('@/server/audit', () => ({ recordAudit: hoistedMocks.recordAudit }));
vi.mock('./consumer-crm-service', () => ({
  lockConsumerAccount: hoistedMocks.lockConsumerAccount,
  reconcileConsumerAccountCrmService: hoistedMocks.reconcileConsumerAccountCrmService,
}));
vi.mock('./equipment-kit-item-service', () => ({
  createKitEquipmentEntry: hoistedMocks.createKitEquipmentEntry,
}));
export const lockConsumerAccount = hoistedMocks.lockConsumerAccount;
export const reconcileConsumerAccountCrmService = hoistedMocks.reconcileConsumerAccountCrmService;
export const createKitEquipmentEntryMock = hoistedMocks.createKitEquipmentEntry;
export const mocks = {
  tx: hoistedMocks.tx,
  recordAudit: hoistedMocks.recordAudit,
  lockConsumerAccount,
  reconcileConsumerAccountCrmService,
  createKitEquipmentEntry: createKitEquipmentEntryMock,
};

export const session: Session = {
  sessionId: 'session-test',
  userId: 'integrator-1',
  organizationId: 'org-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  email: 'integrator@example.com',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

export const accountId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const productId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export const serviceId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
export const kitId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
export const oldItemId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

export function resetEquipmentKitMocks(): void {
  vi.clearAllMocks();
  mocks.tx.consumerAccount.findFirst.mockResolvedValue({ id: accountId });
  mocks.tx.equipmentKit.create.mockResolvedValue({ id: kitId, name: 'Kit portaria' });
  mocks.tx.contractItem.findFirst.mockResolvedValue({
    id: oldItemId,
    status: 'LIGADO',
    serialNumber: 'OLD-SN',
    equipmentKitId: kitId,
    replacedByItemId: null,
    product: { isHardware: true },
  });
  mocks.tx.contractItem.create.mockResolvedValue({ id: 'new-item' });
  mocks.tx.productServiceLink.findMany.mockResolvedValue([]);
  createKitEquipmentEntryMock.mockResolvedValue({
    id: 'replacement-item',
    productId,
    productCode: 'HW-1',
    status: 'DESLIGADO',
  });
}
