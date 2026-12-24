import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';

const mocks = vi.hoisted(() => ({
  recordMovements: vi.fn(),
  transferComodato: vi.fn(),
  uncoupleBundle: vi.fn(),
}));

vi.mock('@/modules/equipment/server/equipment-movement-ledger', () => ({
  recordEquipmentMovements: mocks.recordMovements,
}));
vi.mock('@/modules/billing/server/comodato-inventory-sync', () => ({
  transferComodatoLinksOnRma: mocks.transferComodato,
}));
vi.mock('./equipment-rma-bundle-uncouple', () => ({
  uncoupleBundleComponentsOnRma: mocks.uncoupleBundle,
}));

import { assertRmaSerialsDistinct, syncRmaEquipmentInventory } from './equipment-rma-sync';

describe('equipment-rma-sync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('valida seriais distintos no RMA', () => {
    expect(() => assertRmaSerialsDistinct(null, 'SN-2')).not.toThrow();
    expect(() => assertRmaSerialsDistinct('SN-1', 'SN-2')).not.toThrow();
    expect(() => assertRmaSerialsDistinct('SN-1', 'SN-1')).toThrow(ValidationError);
  });

  it('retorna cedo quando oldSerial está ausente ou tx não possui equipmentInventory', async () => {
    const emptyTx = {} as TenantTransaction;
    await syncRmaEquipmentInventory(emptyTx, {
      oldSerial: null, newSerial: 'SN-2', organizationId: 'org-1', consumerAccountId: 'acc-1', actorId: 'user-1',
    });
    expect(mocks.recordMovements).not.toHaveBeenCalled();
  });

  it('registra movimento, desacopla bundle e transfere comodato para novo serial', async () => {
    const findUnique = vi.fn()
      .mockResolvedValueOnce({
        id: 'inv-old', assignedOrgId: 'org-1', currentConsumerAccountId: 'acc-1',
        comodatoMonthsTotal: 12, comodatoMonthsElapsed: 4,
      })
      .mockResolvedValueOnce({ id: 'inv-new' });
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      equipmentInventory: { findUnique, updateMany },
      equipmentMovement: { createMany: vi.fn() },
    } as unknown as TenantTransaction;

    await syncRmaEquipmentInventory(tx, {
      oldSerial: 'SN-OLD', newSerial: 'SN-NEW', organizationId: 'org-1', consumerAccountId: 'acc-1', actorId: 'user-1',
    });

    expect(mocks.recordMovements).toHaveBeenCalledTimes(1);
    expect(mocks.uncoupleBundle).toHaveBeenCalledTimes(1);
    expect(mocks.transferComodato).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ oldInventoryId: 'inv-old', newInventoryId: 'inv-new' }),
    );
  });
});
