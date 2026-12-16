import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createLicensePrice } from './license-price-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createLicensePrice (bloqueio de escrita avulsa)', () => {
  it('bloqueia criação avulsa de preço e orienta uso do Alterar Comodato', async () => {
    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('Alterar Comodato'),
    });
    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
  });
});
