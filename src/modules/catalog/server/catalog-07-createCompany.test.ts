import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { SERVICE_ID, VALID_CNPJ, productRecord, companyRecord, buildSession } from './catalog-test-data';
import { createCompany } from './company-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createCompany — produto inline', () => {
  it('exige código e nome quando createNewProduct é verdadeiro', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);

    await expect(
      createCompany(buildSession(), {
        name: 'Empresa SA',
        document: VALID_CNPJ,
        createNewProduct: true,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Código e nome do produto são obrigatórios para novo produto.',
      details: { productCode: ['Código do produto é obrigatório.'] },
    });
  });

  it('cria produto inline, vínculo e repasses quando informados', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue(productRecord);
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: 'link-inline' });

    await createCompany(buildSession(), {
      name: 'Empresa SA',
      document: VALID_CNPJ,
      createNewProduct: true,
      productCode: 'HW-9',
      productName: 'Hardware Novo',
      priceAmount: '100,00',
      repassAmount: '10,00',
      supplierShareAmount: '20,00',
      gestorRepassAmount: '30,00',
    });

    expect(harness.tx.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ code: 'HW-9', name: 'Hardware Novo' }),
    });
    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledTimes(1);
    expect(harness.tx.productParticipation.create).toHaveBeenCalledTimes(2);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_PRODUCT_WITH_COMPANY' }),
    });
  });

  it('recusa código de produto inline já existente', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.product.findUnique.mockResolvedValue({ id: SERVICE_ID });

    await expect(
      createCompany(buildSession(), {
        name: 'Empresa SA',
        document: VALID_CNPJ,
        createNewProduct: true,
        productCode: 'HW-9',
        productName: 'Hardware Novo',
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Código de produto já cadastrado.' });
  });
});
