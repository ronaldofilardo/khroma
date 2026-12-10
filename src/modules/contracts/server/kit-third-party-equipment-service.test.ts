import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { session, accountId, kitId } from './equipment-kit-test-fixtures';
import { createThirdPartyEquipment } from './kit-third-party-equipment-service';

describe('createThirdPartyEquipment (registro no cliente, fora de products)', () => {
  it('registra marca, modelo, S/N e local no contractItem sem criar registro em products', async () => {
    const productCreate = vi.fn();
    const tx = {
      product: { create: productCreate },
      contractItem: {
        create: vi.fn().mockResolvedValue({ id: 'asset-third-1' }),
      },
    };
    const now = new Date('2026-12-08T14:00:00.000Z');

    const result = await createThirdPartyEquipment(
      tx as unknown as TenantTransaction,
      session,
      accountId,
      kitId,
      {
        kind: 'thirdParty',
        manufacturer: 'Intelbras',
        name: 'VIP 1230 B',
        serialNumber: ' SN-INT-9988 ',
        installationLocation: 'Portaria Social',
        serviceIds: [],
      },
      now,
    );

    expect(result).toMatchObject({
      id: 'asset-third-1',
      productId: null,
      productCode: null,
      status: 'LIGADO',
    });
    expect(productCreate).not.toHaveBeenCalled();
    expect(tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: null,
        isThirdPartyHardware: true,
        thirdPartyName: 'VIP 1230 B',
        thirdPartyManufacturer: 'Intelbras',
        description: 'Portaria Social — VIP 1230 B',
        serialNumber: 'SN-INT-9988',
        status: 'LIGADO',
        activationStatus: 'ATIVO',
        enabledAt: now,
      }),
    });
  });
});
