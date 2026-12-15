import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, LINK_ID, OTHER_COMPANY_ID, OPENED_AT, productRecord, buildSession } from './catalog-test-data';
import { updateFullProduct } from './product-full-update-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('updateFullProduct (Produtos compostos)', () => {
  it('cria preço vigente quando o valor muda', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);
    harness.tx.licensePrice.findFirst.mockResolvedValue(null);

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      priceAmount: '100,00',
    });

    expect(harness.tx.licensePrice.create).toHaveBeenCalledWith({
      data: { productId: PRODUCT_ID, termMonths: 24, amount: 100, validFrom: expect.any(Date) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'UPDATE_FULL_PRODUCT',
        after: expect.objectContaining({ priceAmount: 100 }),
      }),
    });
  });

  it('não reabre janela de preço quando o valor não muda', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);
    harness.tx.licensePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      amount: 100,
      validFrom: OPENED_AT,
      validTo: null,
    });

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      priceAmount: '100,00',
    });

    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
    expect(harness.tx.licensePrice.update).not.toHaveBeenCalled();
  });

  it('encerra vínculo aberto quando companyId é null', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      companyId: OTHER_COMPANY_ID,
      validFrom: OPENED_AT,
      validTo: null,
      repassAmount: 0,
    });

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      companyId: null,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
    expect(harness.tx.productCompanyLink.create).not.toHaveBeenCalled();
  });

  it('limpa serviços associados quando a lista é vazia', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      associatedServiceIds: [],
    });

    expect(harness.tx.productServiceLink.deleteMany).toHaveBeenCalledWith({
      where: { hardwareId: PRODUCT_ID },
    });
    expect(harness.tx.productServiceLink.createMany).not.toHaveBeenCalled();
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);

    await expect(
      updateFullProduct(buildSession(), { productId: PRODUCT_ID, name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });
});
