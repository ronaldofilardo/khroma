import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as fixtures from './actions-test-fixtures';
import { revalidatePath } from 'next/cache';
import { UnauthorizedError, ValidationError } from '@/server/errors';
import { authenticateRequest } from '@/server/authenticate';
import { updateFullProduct } from '@/modules/catalog/server/product-full-update-service';
import { updateFullProductAction } from './actions/product-update-actions';

beforeEach(fixtures.resetActionMocks);

describe('updateFullProductAction', () => {
  it('normaliza empresa vazia em null e filtra serviços associados sem enviar preços', async () => {
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      name: 'Software Alpha',
      companyId: '   ',
      xeqmateRepassAmount: '12,00',
      associatedServiceIds: [
        '77777777-7777-4777-8777-777777777777',
        '88888888-8888-4888-8888-888888888888',
      ],
    });

    const result = await updateFullProductAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateFullProduct)).toHaveBeenCalledWith(fixtures.SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      name: 'Software Alpha',
      description: undefined,
      isHardware: false,
      hasComodato: false,
      comodatoMonths: null,
      active: undefined,
      companyId: null,
      repassAmount: undefined,
      xeqmateRepassAmount: '12,00',
      sierraRepassAmount: undefined,
      mktRepassAmount: undefined,
      omniRepassAmount: undefined,
      baseServiceId: undefined,
      associatedServiceIds: [
        '77777777-7777-4777-8777-777777777777',
        '88888888-8888-4888-8888-888888888888',
      ],
    });
    expect(result).toEqual({ ok: true, message: 'Produto e repasses atualizados com sucesso.' });
  });

  it('devolve a mensagem canônica da validação do serviço', async () => {
    vi.mocked(updateFullProduct).mockRejectedValueOnce(
      new ValidationError('Dados inválidos para produto.', { productId: ['ID inválido.'] }),
    );
    const formData = fixtures.buildForm({ productId: 'x', name: 'Software Alpha' });

    const result = await updateFullProductAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.message).toBe('Dados inválidos para produto.');
    expect(result.fieldErrors).toEqual({ productId: ['ID inválido.'] });
    expect(result.values).toEqual({ productId: 'x', name: 'Software Alpha' });
  });

  it('devolve falha de sessão quando a autenticação recusa', async () => {
    vi.mocked(authenticateRequest).mockRejectedValueOnce(new UnauthorizedError());
    const formData = fixtures.buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      name: 'Software Alpha',
    });

    const result = await updateFullProductAction({ ok: false, message: '' }, formData);

    expect(result).toEqual({
      ok: false,
      message: 'Sessão ausente ou inválida.',
      values: { productId: '11111111-1111-4111-8111-111111111111', name: 'Software Alpha' },
    });
    expect(vi.mocked(updateFullProduct)).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
