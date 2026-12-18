import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { syncRmaEquipmentServices } from './equipment-rma-service-sync';

const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const HARDWARE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SERVICE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const KIT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const NOW = new Date('2026-12-10T00:00:00.000Z');

const session: Session = {
  sessionId: 'sess-1',
  userId: 'int-1',
  email: 'int@khroma.test',
  role: 'INTEGRADOR',
  organizationId: 'org-1',
  scope: scopeFromRole('INTEGRADOR'),
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

const mocks = vi.hoisted(() => ({
  consumerAccount: { findUnique: vi.fn(), update: vi.fn() },
  productServiceLink: { findMany: vi.fn() },
  product: { findMany: vi.fn() },
  contractItem: { findMany: vi.fn(), create: vi.fn() },
}));
const tx = mocks as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.consumerAccount.findUnique.mockResolvedValue({ contractTermMonths: 36 });
  mocks.productServiceLink.findMany.mockResolvedValue([
    { hardwareId: HARDWARE_ID, serviceId: SERVICE_ID, kind: 'OBRIGATORIO' },
  ]);
  mocks.product.findMany.mockResolvedValue([
    {
      id: SERVICE_ID,
      code: 'KMS-0104',
      name: 'Monitoramento Avançado',
      isHardware: false,
      licensePrices: [{ termMonths: 36, amount: 49, validFrom: new Date('2026-01-01'), validTo: null }],
    },
  ]);
  mocks.contractItem.findMany.mockResolvedValue([]);
  mocks.contractItem.create.mockResolvedValue({ id: 'child-1' });
});

describe('syncRmaEquipmentServices', () => {
  it('queries productServiceLink once and validates required service prices against account termMonths', async () => {
    const result = await syncRmaEquipmentServices(tx, session, {
      oldItemId: 'old-1',
      replacement: { id: 'new-1', productId: HARDWARE_ID, productCode: 'KME-0202', status: 'DESLIGADO' },
      consumerAccountId: ACCOUNT_ID,
      kitId: KIT_ID,
      now: NOW,
    });

    expect(mocks.productServiceLink.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.product.findMany).toHaveBeenCalledTimes(1);
    expect(result.requiredServices).toEqual([
      expect.objectContaining({ productId: SERVICE_ID, productCode: 'KMS-0104' }),
    ]);
  });
});
