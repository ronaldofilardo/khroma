import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { updateCompany } from '@/modules/catalog/server/company-update-service';
import { updateCompanyAction } from './actions/company-actions';

beforeEach(fixtures.resetActionMocks);

describe('updateCompanyAction (parte 1)', () => {
  it('usa a mensagem simples quando não há vínculo novo', async () => {
    const formData = fixtures.buildForm({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
    });

    const result = await updateCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateCompany)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({
        companyId: '22222222-2222-4222-8222-222222222222',
        name: 'Empresa Renomeada',
        active: undefined,
        productId: undefined,
        unlinkProductId: undefined,
      }),
    );
    expect(result).toEqual({ ok: true, message: 'Empresa responsável atualizada com sucesso.' });
  });

  it('usa a mensagem de sincronização quando há produto vinculado', async () => {
    const formData = fixtures.buildForm({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
      productId: '11111111-1111-4111-8111-111111111111',
      unlinkProductId: '99999999-9999-4999-8999-999999999999',
    });

    const result = await updateCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateCompany)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({
        productId: '11111111-1111-4111-8111-111111111111',
        unlinkProductId: '99999999-9999-4999-8999-999999999999',
      }),
    );
    expect(result).toEqual({
      ok: true,
      message: 'Empresa responsável e produtos vinculados com sucesso. Sincronizado com Catálogo.',
    });
  });
});
