import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { createLinkedServices } from './contract-item-linked-services-service';

const hardwareId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const serviceIds = [
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
];
const now = new Date('2026-12-01T00:00:00.000Z');
const prices = [{ termMonths: 24, amount: 10, validFrom: new Date('2026-01-01'), validTo: null }];

const session: Session = {
  sessionId: 'session-test',
  userId: 'integrator-1',
  organizationId: 'org-1',
  role: 'INTEGRADOR',
  scope: scopeFromRole('INTEGRADOR'),
  email: 'integrator@example.com',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

const mocks = vi.hoisted(() => ({
  productServiceLink: { findMany: vi.fn() },
  product: { findMany: vi.fn() },
  contractItem: { create: vi.fn(), createMany: vi.fn() },
}));
const tx = mocks as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.productServiceLink.findMany.mockResolvedValue(
    serviceIds.map((serviceId) => ({ serviceId })),
  );
  mocks.product.findMany.mockResolvedValue([
    { id: serviceIds[0]!, code: 'KMS-0101', name: 'Personalização de APP', licensePrices: prices },
    { id: serviceIds[1]!, code: 'KMS-0102', name: 'Portaria Inteligente', licensePrices: prices },
  ]);
  mocks.contractItem.createMany.mockResolvedValue({ count: 2 });
});

describe('createLinkedServices', () => {
  it('loads and creates every required service in batch without N+1, deduplicating client basics', async () => {
    await createLinkedServices(
      tx,
      session,
      { id: 'account-1' },
      { id: hardwareId, name: 'Roteador 4G', isHardware: true },
      { id: 'asset-1' },
      'SN-1',
      [serviceIds[0]!],
      now,
    );

    expect(mocks.productServiceLink.findMany).toHaveBeenCalledWith({
      where: { hardwareId, kind: 'OBRIGATORIO' },
      select: { serviceId: true },
    });
    expect(mocks.product.findMany).toHaveBeenCalledTimes(1);
    expect(mocks.contractItem.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ productId: serviceIds[0], parentItemId: 'asset-1' }),
        expect.objectContaining({ productId: serviceIds[1], parentItemId: 'asset-1' }),
      ],
    });
    expect(mocks.contractItem.create).not.toHaveBeenCalled();
  });
});
