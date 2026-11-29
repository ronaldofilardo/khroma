import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { ACCOUNT_ID, PRODUCT_ID, buildSession, serviceProduct } from './contracts-service-test-data';
import { createInitialConsumerAsset } from './consumer-account-initial-asset-service';

function tx(): TenantTransaction {
  return harness.tx as unknown as TenantTransaction;
}

beforeEach(resetContractsHarness);

describe('createInitialConsumerAsset (invariante: nasce DESLIGADO)', () => {
  it('vincula o ativo inicial DESLIGADO mesmo com preço vigente', async () => {
    harness.tx.product.findUnique.mockResolvedValue({ ...serviceProduct, deletedAt: null });
    harness.tx.equipmentInventory.findUnique.mockResolvedValue(null);
    harness.tx.contractItem.findFirst.mockResolvedValue(null);
    harness.tx.contractItem.create.mockResolvedValue({ id: 'initial-item', status: 'DESLIGADO' });

    const result = await createInitialConsumerAsset(tx(), buildSession(), ACCOUNT_ID, {
      productId: PRODUCT_ID,
      serialNumber: 'SN-001',
      productDescription: 'Escritório — Software Alpha',
    });

    expect(result?.status).toBe('DESLIGADO');
    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        consumerAccountId: ACCOUNT_ID,
        productId: PRODUCT_ID,
        status: 'DESLIGADO',
        enabledAt: null,
        disabledAt: expect.any(Date),
      }),
    });
  });

  it('não grava nada quando a conta não tem ativo inicial', async () => {
    const result = await createInitialConsumerAsset(tx(), buildSession(), ACCOUNT_ID, {});

    expect(result).toBeNull();
    expect(harness.tx.contractItem.create).not.toHaveBeenCalled();
  });
});
