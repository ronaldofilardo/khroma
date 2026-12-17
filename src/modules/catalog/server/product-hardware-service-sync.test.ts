import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { syncProductHardwareServices } from './product-hardware-service-sync';

const mocks = vi.hoisted(() => ({
  productServiceLink: { deleteMany: vi.fn(), createMany: vi.fn() },
}));

describe('syncProductHardwareServices', () => {
  it('stores multiple basics and gives basic classification precedence over optional', async () => {
    const tx = mocks as unknown as TenantTransaction;

    await syncProductHardwareServices(
      tx,
      'hardware-id',
      ['basic-a', 'basic-b'],
      ['basic-b', 'optional-a', 'basic-a'],
    );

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
  });
});
