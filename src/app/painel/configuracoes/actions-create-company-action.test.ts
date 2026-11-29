import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { createCompany } from '@/modules/catalog/server/company-create-service';
import { createCompanyAction } from './actions/company-create-actions';

beforeEach(fixtures.resetActionMocks);

describe('createCompanyAction', () => {
  it('vincula produto existente e usa a mensagem simples', async () => {
    const formData = fixtures.buildForm({
      name: 'Empresa SA',
      document: '11.222.333/0001-81',
      productId: '  11111111-1111-4111-8111-111111111111  ',
      confirmReplacement: 'on',
    });

    const result = await createCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createCompany)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({
        name: 'Empresa SA',
        document: '11.222.333/0001-81',
        productId: '11111111-1111-4111-8111-111111111111',
        confirmReplacement: true,
        createNewProduct: false,
        productCode: undefined,
      }),
    );
    expect(result).toEqual({
      ok: true,
      message: 'Empresa responsável cadastrada e vinculada com sucesso.',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('usa a mensagem de produto inline quando createNewProduct é true', async () => {
    const formData = fixtures.buildForm({
      name: 'Empresa SA',
      document: '11.222.333/0001-81',
      createNewProduct: 'true',
      productCode: 'hw-9',
      productName: 'Hardware Novo',
    });

    const result = await createCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createCompany)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({ createNewProduct: true, productCode: 'hw-9' }),
    );
    expect(result).toEqual({
      ok: true,
      message: 'Empresa responsável e novo produto cadastrados e vinculados com sucesso.',
    });
  });
});
