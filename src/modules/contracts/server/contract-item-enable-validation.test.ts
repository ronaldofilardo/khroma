import { describe, it, expect, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertAssetCanBeEnabled } from './contract-item-enable-validation';

describe('assertAssetCanBeEnabled — serviço compartilhado de kit', () => {
  it('permite solicitar 1a licenca quando kit tem hardware DESLIGADO mas com S/N associado', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'hw-kit-1' });
    const tx = { contractItem: { findFirst } } as unknown as TenantTransaction;

    await expect(
      assertAssetCanBeEnabled(
        tx,
        {
          consumerAccountId: 'acc-1',
          parentItemId: null,
          equipmentKitId: 'kit-1',
          product: { active: true, isHardware: false },
        },
        'LIGADO',
      ),
    ).resolves.toBeUndefined();

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          equipmentKitId: 'kit-1',
          OR: expect.arrayContaining([
            expect.objectContaining({ serialNumber: { not: null } }),
          ]),
        }),
      }),
    );
  });

  it('recusa servico compartilhado quando kit nao possui nenhum hardware com S/N', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const tx = { contractItem: { findFirst } } as unknown as TenantTransaction;

    await expect(
      assertAssetCanBeEnabled(
        tx,
        {
          consumerAccountId: 'acc-1',
          parentItemId: null,
          equipmentKitId: 'kit-1',
          product: { active: true, isHardware: false },
        },
        'LIGADO',
      ),
    ).rejects.toThrow('número de série');
  });
});
