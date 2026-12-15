import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, OPENED_AT, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createLicensePrice } from './license-price-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createLicensePrice (Preço de licença) (parte 1)', () => {
  it('cria primeiro preço vigente e audita sem histórico', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1', name: 'Software Alpha' });
    harness.tx.licensePrice.findFirst.mockResolvedValue(null);
    harness.tx.licensePrice.create.mockResolvedValue({ id: 'price-1' });

    const result = await createLicensePrice(buildSession(), {
      productId: PRODUCT_ID,
      amount: '99,90',
      validFrom: FUTURE_VIGENCY,
    });

    expect(result.id).toBe('price-1');
    expect(harness.tx.licensePrice.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        termMonths: 24,
        amount: 99.9,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_LICENSE_PRICE', before: Prisma.JsonNull }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });

  it('recusa vigência que não avança a janela aberta', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.licensePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      amount: 100,
      validFrom: OPENED_AT,
      validTo: null,
    });

    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: '2026-06-01',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A nova vigência deve começar depois da vigência atual.',
    });
    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
  });

  it('fecha o preço anterior e audita o histórico', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      amount: 100,
      validFrom: OPENED_AT,
      validTo: null,
    });
    harness.tx.licensePrice.create.mockResolvedValue({ id: 'price-2' });

    await createLicensePrice(buildSession(), {
      productId: PRODUCT_ID,
      amount: '99,90',
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.licensePrice.update).toHaveBeenCalledWith({
      where: { id: 'price-1' },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        before: expect.objectContaining({ amount: 100, validTo: null }),
      }),
    });
  });

  it('valida valor maior que zero', async () => {
    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '0',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para preço de licença.',
      details: { amount: ['O valor deve ser maior que zero.'] },
    });
  });
});
