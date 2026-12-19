import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { PRODUCT_ID, COMPANY_ID, LINK_ID, companyRecord, buildSession } from './catalog-test-data';
import { updateCompany } from './company-update-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('updateCompany (Empresas Fornecedoras)', () => {
  it('atualiza dados e audita antes/depois', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(companyRecord);
    harness.tx.responsibleCompany.update.mockResolvedValue({
      ...companyRecord,
      name: 'Empresa Renomeada',
    });

    await updateCompany(buildSession(), { companyId: COMPANY_ID, name: 'Empresa Renomeada' });

    expect(harness.tx.responsibleCompany.update).toHaveBeenCalledWith({
      where: { id: COMPANY_ID },
      data: { name: 'Empresa Renomeada', active: true },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'UPDATE_COMPANY',
        before: expect.objectContaining({ name: 'Empresa Responsável SA' }),
        after: expect.objectContaining({ name: 'Empresa Renomeada' }),
      }),
    });
  });

  it('recusa empresa inexistente ou excluída', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(null);

    await expect(
      updateCompany(buildSession(), { companyId: COMPANY_ID, name: 'Empresa Renomeada' }),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Empresa responsável não encontrada.',
    });
  });

  it('encerra vínculo ao desvincular produto', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(companyRecord);
    harness.tx.responsibleCompany.update.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({ id: LINK_ID, validTo: null });

    await updateCompany(buildSession(), {
      companyId: COMPANY_ID,
      name: 'Empresa Responsável SA',
      unlinkProductId: PRODUCT_ID,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'END_PRODUCT_LINK' }),
    });
  });

  it('exige código e nome no produto inline', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(companyRecord);
    harness.tx.responsibleCompany.update.mockResolvedValue(companyRecord);

    await expect(
      updateCompany(buildSession(), {
        companyId: COMPANY_ID,
        name: 'Empresa Responsável SA',
        createNewProduct: true,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Código e nome do produto são obrigatórios para novo produto.',
    });
  });

  it('recusa papel sem config:company:manage', async () => {
    await expect(
      updateCompany(buildSession('GESTOR'), { companyId: COMPANY_ID, name: 'Empresa Renomeada' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
