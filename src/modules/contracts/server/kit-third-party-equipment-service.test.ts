import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { session, accountId, kitId } from './equipment-kit-test-fixtures';
import { createThirdPartyEquipment } from './kit-third-party-equipment-service';

describe('createThirdPartyEquipment (registro direto sem homologação)', () => {
  it('registra marca, modelo, S/N e local ja ativo sem texto de homologacao', async () => {
    const tx = {
      product: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'prod-third-1' }),
      },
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
      },
      now,
    );

    expect(result).toMatchObject({ id: 'asset-third-1', productId: 'prod-third-1', status: 'LIGADO' });
    expect(tx.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: 'VIP 1230 B (Intelbras)',
        active: true,
        isHardware: true,
        hasComodato: false,
      }),
    });
    expect(tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        description: 'Portaria Social — VIP 1230 B',
        serialNumber: 'SN-INT-9988',
        status: 'LIGADO',
        activationStatus: 'ATIVO',
        enabledAt: now,
      }),
    });
  });
});
