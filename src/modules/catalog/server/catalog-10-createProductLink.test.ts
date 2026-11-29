import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, COMPANY_ID, LINK_ID, OPENED_AT, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createProductLink } from './product-link-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createProductLink (Vínculos)', () => {
  it('cria vínculo sem janela anterior e audita', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1', name: 'Software Alpha' });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue({ id: COMPANY_ID, name: 'Empresa SA' });
    harness.tx.productCompanyLink.findFirst.mockResolvedValue(null);
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: LINK_ID });

    const result = await createProductLink(buildSession(), {
      productId: PRODUCT_ID,
      companyId: COMPANY_ID,
      validFrom: FUTURE_VIGENCY,
      repassAmount: '10,00',
    });

    expect(result.id).toBe(LINK_ID);
    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        repassAmount: 10,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LINK_PRODUCT_COMPANY', before: Prisma.JsonNull }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createProductLink(buildSession(), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });

  it('recusa empresa inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(null);

    await expect(
      createProductLink(buildSession(), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Empresa responsável não encontrada.' });
  });

  it('recusa vigência que não avança a janela aberta', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue({ id: COMPANY_ID });
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      validFrom: OPENED_AT,
      validTo: null,
    });

    await expect(
      createProductLink(buildSession(), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: '2026-06-01',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A nova vigência deve começar depois da vigência atual.',
      details: { validFrom: ['A nova vigência deve começar depois da vigência atual.'] },
    });
  });

  it('fecha a janela anterior antes de abrir a nova', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue({ id: COMPANY_ID });
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      validFrom: OPENED_AT,
      validTo: null,
    });
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: 'link-new' });

    await createProductLink(buildSession(), {
      productId: PRODUCT_ID,
      companyId: COMPANY_ID,
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
  });

  it('recusa papel sem config:link:manage', async () => {
    await expect(
      createProductLink(buildSession('COORDENADOR'), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
