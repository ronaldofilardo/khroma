import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, COMPANY_ID, LINK_ID, OTHER_COMPANY_ID, VALID_CNPJ, OPENED_AT, companyRecord, buildSession } from './catalog-test-data';
import { createCompany } from './company-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createCompany — vínculo com produto existente', () => {
  it('vincula quando não há fornecedor vigente', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue(null);
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: LINK_ID });

    await createCompany(buildSession(), {
      name: 'Empresa SA',
      document: VALID_CNPJ,
      productId: PRODUCT_ID,
      repassAmount: '10,00',
    });

    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ productId: PRODUCT_ID, companyId: COMPANY_ID, repassAmount: 10 }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LINK_PRODUCT_COMPANY_ON_CREATE' }),
    });
  });

  it('exige confirmação ao substituir fornecedor vigente', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      companyId: OTHER_COMPANY_ID,
      validFrom: OPENED_AT,
      validTo: null,
      product: { name: 'Software Alpha' },
      company: { name: 'Fornecedor Antigo SA' },
    });

    await expect(
      createCompany(buildSession(), {
        name: 'Empresa SA',
        document: VALID_CNPJ,
        productId: PRODUCT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'O produto Software Alpha já possui a empresa Fornecedor Antigo SA como fornecedora vigente. Confirme a substituição e encerramento da vigência anterior para prosseguir.',
      details: {
        confirmReplacement: ['Confirmação de substituição do fornecedor anterior é obrigatória.'],
      },
    });
    expect(harness.tx.productCompanyLink.create).not.toHaveBeenCalled();
  });

  it('encerra a vigência anterior e audita ao confirmar substituição', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      companyId: OTHER_COMPANY_ID,
      validFrom: OPENED_AT,
      validTo: null,
      product: { name: 'Software Alpha' },
      company: { name: 'Fornecedor Antigo SA' },
    });
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: 'link-new' });

    await createCompany(buildSession(), {
      name: 'Empresa SA',
      document: VALID_CNPJ,
      productId: PRODUCT_ID,
      confirmReplacement: true,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'END_PRODUCT_LINK_REPLACEMENT' }),
    });
  });

  it('recusa papel sem config:company:manage', async () => {
    await expect(
      createCompany(buildSession('INTEGRADOR'), { name: 'Empresa SA', document: VALID_CNPJ }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
