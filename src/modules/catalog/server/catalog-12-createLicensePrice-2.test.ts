import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createLicensePrice } from './license-price-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createLicensePrice (Preço de licença) (parte 2)', () => {
  it('recusa papel sem config:license-price:manage', async () => {
    await expect(
      createLicensePrice(buildSession('FUNCIONARIO'), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
