import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, COMPANY_ID, FUTURE_VIGENCY, productRecord, buildSession } from './catalog-test-data';
import { createFullProduct } from './product-full-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createFullProduct (Produtos compostos)', () => {
  it('cria apenas o produto quando não há preço, empresa ou participação', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue(productRecord);

    await createFullProduct(buildSession(), { code: 'soft-1', name: 'Software Alpha' });

    expect(harness.tx.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ code: 'SOFT-1' }),
    });
    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
    expect(harness.tx.productCompanyLink.create).not.toHaveBeenCalled();
    expect(harness.tx.productParticipation.create).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_FULL_PRODUCT' }),
    });
  });

  it('anexa preço, vínculo e participação com percentual calculado', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue(productRecord);

    await createFullProduct(buildSession(), {
      code: 'soft-1',
      name: 'Software Alpha',
      priceAmount: '100,00',
      priceValidFrom: FUTURE_VIGENCY,
      companyId: COMPANY_ID,
      repassAmount: '10,00',
      linkValidFrom: FUTURE_VIGENCY,
      participationActor: 'SPE',
      participationRole: 'Fornecedor SPE',
      shareAmount: '20,00',
      participationValidFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.licensePrice.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        termMonths: 24,
        amount: 100,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        repassAmount: 10,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sharePercent: 20, status: 'APROVADA', role: 'Fornecedor SPE' }),
    });
  });

  it('recusa código já cadastrado', async () => {
    harness.tx.product.findUnique.mockResolvedValue({ id: PRODUCT_ID });

    await expect(
      createFullProduct(buildSession(), { code: 'SOFT-1', name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Código de produto já cadastrado.' });
  });

  it('valida entrada com Zod', async () => {
    await expect(createFullProduct(buildSession(), { code: 'a', name: 'X' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para produto.',
    });
  });
});
