import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertAccountHasEquipmentForStandaloneService } from './contract-item-parent-validation';

describe('assertAccountHasEquipmentForStandaloneService', () => {
  it('consulta apenas equipamentos de terceiros, Não-Khroma ou hardwares com serviços homologados', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'cam-1' });
    const tx = { contractItem: { findFirst } } as unknown as TenantTransaction;

    await assertAccountHasEquipmentForStandaloneService(tx, { isHardware: false }, undefined, 'acc-1');

    expect(findFirst).toHaveBeenCalledWith({
      where: {
        consumerAccountId: 'acc-1',
        parentItemId: null,
        deletedAt: null,
        OR: [
          { isThirdPartyHardware: true },
          { product: { is: { isHardware: true, hasComodato: false, active: true, deletedAt: null } } },
          {
            product: {
              is: {
                isHardware: true,
                active: true,
                deletedAt: null,
                hardwareServiceLinks: { some: {} },
              },
            },
          },
        ],
      },
      select: { id: true },
    });
  });

  it('rejeita serviço avulso quando conta não possui câmera nem equipamento de terceiros', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const tx = { contractItem: { findFirst } } as unknown as TenantTransaction;

    await expect(
      assertAccountHasEquipmentForStandaloneService(tx, { isHardware: false }, undefined, 'acc-1'),
    ).rejects.toThrow('Não é possível vincular serviços a um consumidor sem equipamentos físicos instalados.');
  });
});
