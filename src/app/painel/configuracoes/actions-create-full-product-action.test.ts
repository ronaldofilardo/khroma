import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { createFullProduct } from '@/modules/catalog/server/product-full-create-service';
import { createFullProductAction } from './actions/product-create-actions';

beforeEach(fixtures.resetActionMocks);

describe('createFullProductAction', () => {
  it('ignora comodato e repasse quando o produto não é hardware', async () => {
    const formData = fixtures.buildForm({
      code: 'soft-1',
      name: 'Software Alpha',
      hasComodato: 'on',
      comodatoMonths: '24',
      repassAmount: '10,00',
    });

    const result = await createFullProductAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createFullProduct)).toHaveBeenCalledWith(fixtures.SESSION, {
      code: 'soft-1',
      name: 'Software Alpha',
      description: undefined,
      isHardware: false,
      hasComodato: false,
      comodatoMonths: undefined,
      companyId: undefined,
      repassAmount: undefined,
      linkValidFrom: undefined,
      participationActor: undefined,
      participationRole: undefined,
      shareAmount: undefined,
      participationValidFrom: undefined,
      xeqmateRepassAmount: undefined,
      sierraRepassAmount: undefined,
      mktRepassAmount: undefined,
      omniRepassAmount: undefined,
      baseServiceId: undefined,
      associatedServiceIds: [],
    });
    expect(result).toEqual({ ok: true, message: 'Produto completo cadastrado com sucesso.' });
  });

  it('mantém comodato e repasse quando o produto é hardware sem enviar preços avulsos', async () => {
    const formData = fixtures.buildForm({
      code: 'hw-9',
      name: 'Hardware Novo',
      isHardware: 'true',
      hasComodato: 'true',
      comodatoMonths: '24',
      repassAmount: '10,00',
      sierraRepassAmount: '25,00',
    });

    await createFullProductAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createFullProduct)).toHaveBeenCalledWith(
      fixtures.SESSION,
      expect.objectContaining({
        isHardware: true,
        hasComodato: true,
        comodatoMonths: 24,
        repassAmount: '10,00',
        sierraRepassAmount: '25,00',
      }),
    );
  });
});
