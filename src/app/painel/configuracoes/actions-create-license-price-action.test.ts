import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { createLicensePrice } from '@/modules/catalog/server/license-price-service';
import { createLicensePriceAction } from './actions/price-actions';

beforeEach(fixtures.resetActionMocks);

describe('createLicensePriceAction', () => {
  it('passa produto, valor e vigência', async () => {
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      amount: '99,90',
      validFrom: '2026-12-01',
    });

    const result = await createLicensePriceAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createLicensePrice)).toHaveBeenCalledWith(fixtures.SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      termMonths: 24,
      amount: '99,90',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Preço de licença cadastrado com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });
});
