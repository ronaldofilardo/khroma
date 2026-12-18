import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { syncProductHardwareServices } from './product-hardware-service-sync';

const mocks = vi.hoisted(() => ({
  product: { findMany: vi.fn() },
  productServiceLink: { findMany: vi.fn(), deleteMany: vi.fn(), createMany: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.productServiceLink.findMany.mockResolvedValue([]);
});

describe('syncProductHardwareServices', () => {
  it('stores multiple basics, gives basic precedence over optional, and returns before/after snapshot', async () => {
    const tx = mocks as unknown as TenantTransaction;
    mocks.productServiceLink.findMany.mockResolvedValueOnce([
      { serviceId: 'old-basic', kind: 'OBRIGATORIO' },
    ]);
    mocks.product.findMany.mockResolvedValueOnce([
      { id: 'basic-a', code: 'KMS-0101' },
      { id: 'basic-b', code: 'KMS-0102' },
      { id: 'optional-a', code: 'KMS-0104' },
    ]);

    const snapshot = await syncProductHardwareServices(
      tx,
      'hardware-id',
      ['basic-a', 'basic-b'],
      ['basic-b', 'optional-a', 'basic-a'],
    );

    expect(mocks.product.findMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['basic-a', 'basic-b', 'optional-a'] },
        active: true,
        deletedAt: null,
        isHardware: false,
      },
      select: { id: true, code: true },
    });
    expect(mocks.productServiceLink.deleteMany).toHaveBeenCalledWith({
      where: { hardwareId: 'hardware-id' },
    });
    expect(mocks.productServiceLink.createMany).toHaveBeenCalledWith({
      data: [
        { hardwareId: 'hardware-id', serviceId: 'basic-a', kind: 'OBRIGATORIO' },
        { hardwareId: 'hardware-id', serviceId: 'basic-b', kind: 'OBRIGATORIO' },
        { hardwareId: 'hardware-id', serviceId: 'optional-a', kind: 'OPCIONAL' },
      ],
      skipDuplicates: true,
    });
    expect(snapshot).toEqual({
      before: { baseServiceIds: ['old-basic'], associatedServiceIds: [] },
      after: { baseServiceIds: ['basic-a', 'basic-b'], associatedServiceIds: ['optional-a'] },
    });
  });

  it('rejects KMC-0101 account CRM license without mutating links', async () => {
    const tx = mocks as unknown as TenantTransaction;
    mocks.product.findMany.mockResolvedValueOnce([{ id: 'crm-id', code: 'KMC-0101' }]);

    await expect(
      syncProductHardwareServices(tx, 'hardware-id', ['crm-id'], []),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(mocks.productServiceLink.deleteMany).not.toHaveBeenCalled();
    expect(mocks.productServiceLink.createMany).not.toHaveBeenCalled();
  });

  it('rejects inactive, hardware, or unknown service IDs without mutating links', async () => {
    const tx = mocks as unknown as TenantTransaction;
    mocks.product.findMany.mockResolvedValueOnce([{ id: 'basic-a', code: 'KMS-0101' }]);

    await expect(
      syncProductHardwareServices(tx, 'hardware-id', ['basic-a', 'invalid-id'], []),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(mocks.productServiceLink.deleteMany).not.toHaveBeenCalled();
    expect(mocks.productServiceLink.createMany).not.toHaveBeenCalled();
  });
});
